const forge = require('node-forge');
const fs = require('fs');
const path = require('path');

// Create SSL directory if it doesn't exist
const sslDir = path.join(__dirname, '../ssl');
if (!fs.existsSync(sslDir)) {
  fs.mkdirSync(sslDir);
}

// Generate private key and certificate
const privateKeyPath = path.join(sslDir, 'server.key');
const certificatePath = path.join(sslDir, 'server.crt');

// Generate a keypair
const keys = forge.pki.rsa.generateKeyPair(2048);

// Create a certificate
const cert = forge.pki.createCertificate();
cert.publicKey = keys.publicKey;
cert.serialNumber = '01';
cert.validity.notBefore = new Date();
cert.validity.notAfter = new Date();
cert.validity.notAfter.setFullYear(cert.validity.notBefore.getFullYear() + 1);

// Add subject and issuer information
const attrs = [{
  name: 'commonName',
  value: 'localhost'
}, {
  name: 'organizationName',
  value: 'Local Development'
}, {
  name: 'countryName',
  value: 'US'
}];

cert.setSubject(attrs);
cert.setIssuer(attrs);

// Sign the certificate
cert.sign(keys.privateKey);

// Convert to PEM format
const privateKeyPem = forge.pki.privateKeyToPem(keys.privateKey);
const certificatePem = forge.pki.certificateToPem(cert);

// Save private key and certificate
fs.writeFileSync(privateKeyPath, privateKeyPem);
fs.writeFileSync(certificatePath, certificatePem);

console.log('SSL certificate and private key generated successfully!');
console.log('Private key:', privateKeyPath);
console.log('Certificate:', certificatePath);
console.log('\nCertificate content (first 100 chars):');
console.log(certificatePem.substring(0, 100));
console.log('\nPrivate key content (first 100 chars):');
console.log(privateKeyPem.substring(0, 100)); 