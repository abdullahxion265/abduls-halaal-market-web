module.exports = {
  apps: [
    {
      name: 'halaal-market',
      cwd: '/var/www/halaal-market/server',
      script: 'index.js',
      env: { NODE_ENV: 'production' },
      max_memory_restart: '300M',
      time: true, // timestamp every log line
    },
  ],
};
