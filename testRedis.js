const { createClient } = require('redis');

const client = createClient({
  url: 'redis://127.0.0.1:6379'
});

client.on('error', (err) => {
  console.log('Redis Error:', err);
});

client.on('connect', () => {
  console.log('Redis Connected');
});

client.on('ready', () => {
  console.log('Redis Ready to Use');
});

(async () => {
  await client.connect();

  await client.set('test', 'Hello Stephen');
  const value = await client.get('test');

  console.log('Stored Value:', value);

  await client.quit();
})();