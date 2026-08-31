import app from './src/app.js'

const server = app.listen(3001, async () => {
  try {
    const res = await fetch('http://localhost:3001/api/auth/register', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ username: `e2e_http_${Date.now()}`, password: 'password123' }),
    })
    console.log('STATUS', res.status)
    console.log('BODY', await res.text())
  } catch (e) {
    console.error('FETCH ERR', e)
  } finally {
    server.close()
    process.exit(0)
  }
})
