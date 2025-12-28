const dns = require('dns');

const domain = 'cluster0.q2l0j6k.mongodb.net';

console.log(`Resolving TXT records for: ${domain}`);

dns.resolveTxt(domain, (err, records) => {
    if (err) {
        console.error('DNS Resolution Failed:', err);
        return;
    }

    console.log('TXT Records found:');
    console.log(JSON.stringify(records, null, 2));
});
