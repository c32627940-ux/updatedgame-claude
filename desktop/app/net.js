// Online play: one player's PC is the host, up to 3 friends connect straight to it.
// No server in the middle. Everything on the wire is encrypted with a key that only exists inside the join code.
const net = require('net');
const dgram = require('dgram');
const http = require('http');
const os = require('os');
const crypto = require('crypto');

const PORT = 27606;
const MAX_FRAME = 32768;
const ABC = '0123456789ABCDEFGHJKMNPQRSTVWXYZ';
const ipNum = (s) => s.split('.').map(Number);
const isIp = (s) => /^\d{1,3}(\.\d{1,3}){3}$/.test(s || '') && ipNum(s).every((n) => n < 256);
const isLan = (s) => /^(10\.|192\.168\.|172\.(1[6-9]|2\d|3[01])\.)/.test(s);
const isCgnat = (s) => /^100\.(6[4-9]|[7-9]\d|1[01]\d|12[0-7])\./.test(s);

function encode(buf) {
  let bits = 0n;
  for (const b of buf) bits = (bits << 8n) | BigInt(b);
  const n = Math.ceil((buf.length * 8) / 5);
  let s = '';
  for (let i = 0; i < n; i++) (s = ABC[Number(bits & 31n)] + s), (bits >>= 5n);
  return s.match(/.{1,6}/g).join('-');
}
function decode(str, len) {
  const s = String(str).toUpperCase().replace(/O/g, '0').replace(/[IL]/g, '1').replace(/[^0-9A-Z]/g, '');
  if (s.length !== Math.ceil((len * 8) / 5)) return null;
  let bits = 0n;
  for (const c of s) {
    const v = ABC.indexOf(c);
    if (v < 0) return null;
    bits = (bits << 5n) | BigInt(v);
  }
  const out = Buffer.alloc(len);
  for (let i = len - 1; i >= 0; i--) (out[i] = Number(bits & 255n)), (bits >>= 8n);
  return bits ? null : out;
}
// 1 version, 4 public, 4 home network, 4 vpn, 2 port, 10 key, 1 check
const CODE_LEN = 26;
function makeCode(pub, lan, vpn, port, key) {
  const b = Buffer.alloc(CODE_LEN);
  b[0] = 1;
  [pub, lan, vpn].forEach((ip, i) => isIp(ip) && Buffer.from(ipNum(ip)).copy(b, 1 + i * 4));
  b.writeUInt16BE(port, 13);
  key.copy(b, 15);
  b[25] = crypto.createHash('sha256').update(b.subarray(0, 25)).digest()[0];
  return encode(b);
}
function readCode(code) {
  const b = decode(code, CODE_LEN);
  if (!b || b[0] !== 1 || b[25] !== crypto.createHash('sha256').update(b.subarray(0, 25)).digest()[0]) return null;
  const ips = [1, 5, 9].map((o) => [...b.subarray(o, o + 4)].join('.')).filter((s) => s !== '0.0.0.0');
  return { ips: [...new Set(ips)], port: b.readUInt16BE(13), key: b.subarray(15, 25) };
}

// one encrypted, length-prefixed JSON stream over a socket
function link(sock, key, isHost, onMsg, onReady) {
  sock.setNoDelay(true);
  sock.setKeepAlive(true, 5000);
  const mine = crypto.randomBytes(16);
  let buf = Buffer.alloc(0),
    tx = null,
    rx = null,
    nt = 0n,
    nr = 0n,
    dead = false;
  const iv = (n) => {
    const b = Buffer.alloc(12);
    b.writeBigUInt64BE(n, 4);
    return b;
  };
  const kill = () => {
    dead = true;
    sock.destroy();
  };
  sock.write(mine);
  sock.on('data', (d) => {
    if (dead) return;
    buf = buf.length ? Buffer.concat([buf, d]) : d;
    if (!rx) {
      if (buf.length < 16) return;
      const theirs = buf.subarray(0, 16);
      const salt = isHost ? Buffer.concat([mine, theirs]) : Buffer.concat([theirs, mine]);
      const k = (info) => Buffer.from(crypto.hkdfSync('sha256', key, salt, info, 32));
      (tx = k(isHost ? 'h' : 'c')), (rx = k(isHost ? 'c' : 'h'));
      buf = buf.subarray(16);
      onReady();
    }
    while (!dead && buf.length >= 4) {
      const n = buf.readUInt32BE(0);
      if (n < 17 || n > MAX_FRAME) return kill();
      if (buf.length < 4 + n) return;
      const f = buf.subarray(4, 4 + n);
      buf = buf.subarray(4 + n);
      let m;
      try {
        const c = crypto.createDecipheriv('aes-256-gcm', rx, iv(nr++));
        c.setAuthTag(f.subarray(0, 16));
        m = JSON.parse(Buffer.concat([c.update(f.subarray(16)), c.final()]).toString('utf8'));
      } catch {
        return kill(); // wrong code, or someone poking at the port
      }
      onMsg(m);
    }
  });
  return {
    send(m) {
      if (dead || !tx || sock.destroyed) return;
      // a friend on bad internet: skip position updates instead of piling them up
      if (m && m.m && m.m.t === 's' && sock.writableLength > 65536) return;
      const c = crypto.createCipheriv('aes-256-gcm', tx, iv(nt++));
      const e = Buffer.concat([c.update(JSON.stringify(m), 'utf8'), c.final()]);
      const h = Buffer.alloc(4);
      h.writeUInt32BE(e.length + 16, 0);
      sock.write(Buffer.concat([h, c.getAuthTag(), e]));
    },
    kill,
  };
}

/* ---- finding the way in: own addresses, public address, router port ---- */
function ownIps() {
  let lan = null,
    vpn = null;
  for (const list of Object.values(os.networkInterfaces()))
    for (const a of list || []) {
      if (a.family !== 'IPv4' || a.internal) continue;
      if (isCgnat(a.address) || /^(25|26)\./.test(a.address)) vpn ??= a.address;
      else if (isLan(a.address) && (!lan || (/^192\.168\./.test(a.address) && !/^192\.168\./.test(lan)))) lan = a.address;
    }
  return { lan, vpn };
}
// the address this PC uses to reach the internet, so virtual adapters don't get picked
function routeIp() {
  return new Promise((ok) => {
    const s = dgram.createSocket('udp4');
    s.on('error', () => ok(null));
    s.connect(53, '1.1.1.1', () => {
      let a = null;
      try {
        a = s.address().address;
      } catch {}
      s.close();
      ok(a);
    });
  });
}
function publicIp() {
  return new Promise((ok) => {
    const s = dgram.createSocket('udp4'),
      id = crypto.randomBytes(12),
      q = Buffer.concat([Buffer.from([0, 1, 0, 0, 0x21, 0x12, 0xa4, 0x42]), id]);
    const end = (v) => {
      clearTimeout(t);
      try {
        s.close();
      } catch {}
      ok(v);
    };
    const t = setTimeout(() => end(null), 2500);
    s.on('error', () => end(null));
    s.on('message', (m) => {
      if (m.length < 20 || !m.subarray(8, 20).equals(id)) return;
      for (let o = 20; o + 4 <= m.length; ) {
        const type = m.readUInt16BE(o),
          len = m.readUInt16BE(o + 2);
        if (type === 0x20 && len >= 8 && m[o + 5] === 1) return end([...m.subarray(o + 8, o + 12)].map((b, i) => b ^ q[4 + i]).join('.'));
        o += 4 + len + ((4 - (len % 4)) % 4);
      }
    });
    for (const [h, p] of [['stun.l.google.com', 19302], ['stun.cloudflare.com', 3478]]) s.send(q, p, h, () => {});
  });
}
function get(url, opt = {}, body) {
  return new Promise((ok, no) => {
    const r = http.request(url, { timeout: 2500, ...opt }, (s) => {
      let d = '';
      s.setEncoding('utf8');
      s.on('data', (c) => ((d += c), d.length > 262144 && r.destroy()));
      s.on('end', () => (s.statusCode < 300 ? ok(d) : no(new Error('http ' + s.statusCode + ' ' + (/<errorCode>(\d+)/.exec(d)?.[1] || '')))));
    });
    r.on('error', no);
    r.on('timeout', () => r.destroy(new Error('timeout')));
    r.end(body);
  });
}
function findRouter() {
  return new Promise((ok) => {
    const s = dgram.createSocket({ type: 'udp4', reuseAddr: true });
    let done = false;
    const seen = new Set();
    const end = (v) => {
      if (done) return;
      done = true;
      clearTimeout(t);
      try {
        s.close();
      } catch {}
      ok(v);
    };
    const t = setTimeout(() => end(null), 3500);
    s.on('error', () => end(null));
    s.on('message', async (m, from) => {
      const loc = /^location:\s*(\S+)/im.exec(m.toString('latin1'))?.[1];
      if (!loc || seen.has(loc)) return;
      seen.add(loc);
      try {
        const u = new URL(loc);
        if (u.protocol !== 'http:' || u.hostname !== from.address || !isLan(u.hostname)) return;
        const xml = await get(u);
        for (const svc of xml.split(/<service>/i).slice(1)) {
          const type = /<serviceType>\s*(urn:schemas-upnp-org:service:WAN(?:IP|PPP)Connection:\d)\s*</i.exec(svc)?.[1],
            c = /<controlURL>\s*([^<\s]+)/i.exec(svc)?.[1];
          if (type && c) {
            const ctl = new URL(c, u);
            if (ctl.hostname === u.hostname) return end({ ctl, type });
          }
        }
      } catch {}
    });
    for (const st of ['urn:schemas-upnp-org:device:InternetGatewayDevice:1', 'urn:schemas-upnp-org:service:WANIPConnection:1', 'urn:schemas-upnp-org:device:InternetGatewayDevice:2'])
      s.send(`M-SEARCH * HTTP/1.1\r\nHOST: 239.255.255.250:1900\r\nMAN: "ssdp:discover"\r\nMX: 2\r\nST: ${st}\r\n\r\n`, 1900, '239.255.255.250', () => {});
  });
}
const soap = (r, act, args = '') =>
  get(
    r.ctl,
    { method: 'POST', headers: { 'Content-Type': 'text/xml; charset="utf-8"', SOAPAction: `"${r.type}#${act}"` } },
    `<?xml version="1.0"?><s:Envelope xmlns:s="http://schemas.xmlsoap.org/soap/envelope/" s:encodingStyle="http://schemas.xmlsoap.org/soap/encoding/"><s:Body><u:${act} xmlns:u="${r.type}">${args}</u:${act}></s:Body></s:Envelope>`,
  );
async function openPort(port, lan) {
  const r = await findRouter();
  if (!r) return { ok: false };
  const add = (lease) =>
    soap(
      r,
      'AddPortMapping',
      `<NewRemoteHost></NewRemoteHost><NewExternalPort>${port}</NewExternalPort><NewProtocol>TCP</NewProtocol><NewInternalPort>${port}</NewInternalPort><NewInternalClient>${lan}</NewInternalClient><NewEnabled>1</NewEnabled><NewPortMappingDescription>Zone 6 ATL Trenches</NewPortMappingDescription><NewLeaseDuration>${lease}</NewLeaseDuration>`,
    );
  try {
    try {
      await add(14400);
    } catch {
      await add(0);
    }
  } catch {
    return { ok: false, router: true };
  }
  let ext = null;
  try {
    ext = /<NewExternalIPAddress>\s*([\d.]+)/.exec(await soap(r, 'GetExternalIPAddress'))?.[1] || null;
  } catch {}
  return {
    ok: true,
    ext,
    close: () => soap(r, 'DeletePortMapping', `<NewRemoteHost></NewRemoteHost><NewExternalPort>${port}</NewExternalPort><NewProtocol>TCP</NewProtocol>`).catch(() => {}),
  };
}

/* ---- the session ---- */
class Online {
  constructor(emit) {
    this.emit = emit;
    this.role = null;
    this.gen = 0;
  }
  async host(hello, opt = {}) {
    await this.leave();
    const gen = this.gen;
    this.key = crypto.randomBytes(10);
    this.peers = new Map();
    this.hello = hello;
    this.bad = new Map();
    const srv = (this.srv = net.createServer((s) => this.guest(s)));
    srv.maxConnections = 12;
    const listen = (p) =>
      new Promise((ok, no) => {
        const er = (e) => no(e);
        srv.once('error', er);
        srv.listen(p, '0.0.0.0', () => (srv.off('error', er), ok(srv.address().port)));
      });
    let port = 0;
    for (const p of opt.port !== undefined ? [opt.port] : [PORT, PORT + 1, PORT + 2, 0]) {
      try {
        port = await listen(p);
        break;
      } catch {}
    }
    if (!port) return { ok: false, why: 'port' };
    srv.on('error', () => {});
    this.role = 'host';
    this.id = 1;
    this.port = port;
    const own = ownIps(),
      out = await routeIp(),
      lan = out && isLan(out) ? out : own.lan;
    // with a quiet option for tests: stay on this machine
    const [pub, map] = opt.local ? [null, { ok: false }] : await Promise.all([publicIp(), lan ? openPort(port, lan) : { ok: false }]);
    if (gen !== this.gen) {
      map.close?.();
      return { ok: false, why: 'left' };
    }
    this.map = map;
    const realExt = map.ext && isIp(map.ext) && !isLan(map.ext) && !isCgnat(map.ext) ? map.ext : null;
    const direct = out && !isLan(out) && !isCgnat(out);
    const reach = direct || (map.ok && (realExt ? !pub || pub === realExt : !map.ext && !!pub)) ? 'internet' : map.ok ? 'carrier' : map.router ? 'refused' : 'closed';
    return { ok: true, id: 1, code: makeCode(pub || realExt, opt.local ? '127.0.0.1' : lan, own.vpn, port, this.key), reach, port, lan, vpn: !!own.vpn };
  }
  guest(sock) {
    const ip = sock.remoteAddress || '';
    sock.on('error', () => {});
    if ((this.bad.get(ip) || 0) > 12) return sock.destroy();
    let id = 0,
      n = 0,
      at = Date.now();
    const wait = setTimeout(() => !id && l.kill(), 6000);
    const l = link(
      sock,
      this.key,
      true,
      (m) => {
        const now = Date.now();
        if (now - at > 1000) (at = now), (n = 0);
        if (++n > 260) return l.kill();
        if (!id) {
          if (m?.k !== 'hello' || !m.hello || typeof m.hello !== 'object') return l.kill();
          if (m.hello.ver !== this.hello.ver) {
            l.send({ k: 'no', why: 'version', ver: this.hello.ver });
            return setTimeout(l.kill, 300);
          }
          id = [2, 3, 4].find((i) => !this.peers.has(i)) || 0;
          if (!id) {
            l.send({ k: 'no', why: 'full' });
            return setTimeout(l.kill, 300);
          }
          clearTimeout(wait);
          const roster = [[1, this.hello], ...[...this.peers].map(([i, p]) => [i, p.hello])];
          this.peers.set(id, { l, hello: m.hello, seen: now });
          l.send({ k: 'in', id, roster });
          this.fan({ k: 'join', id, hello: m.hello }, id);
          this.emit({ ev: 'join', id, hello: m.hello });
          return;
        }
        this.peers.get(id).seen = now;
        if (m?.k !== 'm' || !m.m) return;
        if (m.to === 1 || !m.to) this.emit({ ev: 'msg', from: id, m: m.m });
        if (m.to !== 1) this.fan({ k: 'm', from: id, m: m.m }, id, m.to);
      },
      () => {},
    );
    sock.on('close', () => {
      clearTimeout(wait);
      if (!id) return void this.bad.set(ip, (this.bad.get(ip) || 0) + 1);
      if (this.peers?.get(id)?.l !== l) return;
      this.peers.delete(id);
      this.fan({ k: 'left', id });
      this.emit({ ev: 'left', id });
    });
  }
  fan(m, not, to) {
    for (const [i, p] of this.peers) if (i !== not && (!to || i === to)) p.l.send(m);
  }
  async join(code, hello) {
    await this.leave();
    const gen = this.gen,
      c = readCode(code);
    if (!c) return { ok: false, why: 'code' };
    return new Promise((ok) => {
      const socks = [];
      let won = false,
        left = c.ips.length;
      const fail = (why, ver) => {
        if (won) return;
        won = true;
        clearTimeout(t);
        socks.forEach((s) => s.destroy());
        ok({ ok: false, why, ver });
      };
      const t = setTimeout(() => fail('reach'), 9000);
      if (!left) return fail('code');
      for (const ip of c.ips) {
        const s = net.connect({ host: ip, port: c.port });
        socks.push(s);
        let mine = false;
        s.on('error', () => {});
        const l = link(
          s,
          c.key,
          false,
          (m) => {
            if (gen !== this.gen) return l.kill();
            if (m.k === 'no') return fail(m.why, m.ver);
            if (m.k === 'in') {
              if (won) return l.kill();
              won = mine = true;
              clearTimeout(t);
              socks.forEach((x) => x !== s && x.destroy());
              this.role = 'guest';
              this.id = m.id;
              this.l = l;
              return ok({ ok: true, id: m.id, roster: m.roster });
            }
            if (!mine) return;
            if (m.k === 'join') this.emit({ ev: 'join', id: m.id, hello: m.hello });
            else if (m.k === 'left') this.emit({ ev: 'left', id: m.id });
            else if (m.k === 'm') this.emit({ ev: 'msg', from: m.from, m: m.m });
          },
          () => l.send({ k: 'hello', hello }),
        );
        s.on('close', () => {
          if (mine) {
            if (gen === this.gen && this.role) ((this.role = null), this.emit({ ev: 'closed' }));
          } else if (--left <= 0) fail('reach');
        });
      }
    });
  }
  send(m, to) {
    if (this.role === 'host') this.fan({ k: 'm', from: 1, m }, 0, to);
    else if (this.role === 'guest') this.l.send(to ? { k: 'm', m, to } : { k: 'm', m });
  }
  async leave() {
    this.gen++;
    const { srv, l, map, peers } = this;
    this.role = this.srv = this.l = this.map = null;
    this.peers = new Map();
    l?.kill();
    if (peers) for (const p of peers.values()) p.l.kill();
    if (srv) srv.close();
    await map?.close?.();
  }
}
module.exports = { Online, makeCode, readCode };
