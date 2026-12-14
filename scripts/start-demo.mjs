import { spawn } from 'node:child_process'

const isWindows = process.platform === 'win32'
const command = isWindows ? 'cmd.exe' : 'npm'
const args = isWindows
  ? ['/d', '/s', '/c', 'npm run start:demo --prefix backend']
  : ['run', 'start:demo', '--prefix', 'backend']
const server = spawn(command, args, {
  stdio: 'inherit',
  env: {
    ...process.env,
    DATABASE_URL: process.env.DATABASE_URL ?? 'file:../data/servicephone.db',
    SERVE_FRONTEND: 'true',
  },
})

server.on('error', (error) => {
  console.error('Unable to start the local demo server:', error)
  process.exitCode = 1
})
server.on('exit', (code, signal) => {
  if (signal) process.exitCode = signal === 'SIGINT' ? 0 : 1
  else process.exitCode = code ?? 1
})
