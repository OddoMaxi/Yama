module.exports = {
  apps: [
    {
      name: 'gps-backend',
      script: 'dist/server.js',
      cwd: '/var/www/gps-backend',
      instances: 1,
      exec_mode: 'fork',
      env_production: {
        NODE_ENV: 'production',
        PORT: 3000,
      },
      error_file: '/var/log/pm2/gps-backend-error.log',
      out_file: '/var/log/pm2/gps-backend-out.log',
      merge_logs: true,
      restart_delay: 3000,
      max_restarts: 10,
    },
    {
      name: 'gps-frontend',
      script: 'node_modules/.bin/next',
      args: 'start --port 3001',
      cwd: '/var/www/gps-frontend',
      instances: 1,
      exec_mode: 'fork',
      env_production: {
        NODE_ENV: 'production',
        PORT: 3001,
      },
      error_file: '/var/log/pm2/gps-frontend-error.log',
      out_file: '/var/log/pm2/gps-frontend-out.log',
      merge_logs: true,
      restart_delay: 3000,
      max_restarts: 10,
    },
  ],
};
