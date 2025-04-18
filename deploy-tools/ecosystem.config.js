module.exports = {
  apps: [{
    name: 'backend',
    script: './dist/server.js',
    cwd: '/home/ec2-user/backend',
    env: {
      NODE_ENV: 'production',
      PORT: 3001
    }
  }, {
    name: 'udf-server',
    script: 'server.js',
    cwd: '/home/ec2-user/udf-server',
    env: {
      NODE_ENV: 'production',
      PORT: 3002
    }
  }]
};