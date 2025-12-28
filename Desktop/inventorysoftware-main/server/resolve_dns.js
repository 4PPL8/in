const dns = require('dns');

const domain = '_mongodb._tcp.cluster0.q2l0j6k.mongodb.net';

console.log(`Resolving SRV records for: ${domain}`);

dns.resolveSrv(domain, (err, addresses) => {
    if (err) {
        console.error('DNS Resolution Failed:', err);
        return;
    }

    console.log('SRV Records found:');
    console.log(JSON.stringify(addresses, null, 2));
});
