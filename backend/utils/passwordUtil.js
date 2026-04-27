const bcrypt = require('bcryptjs')

const password = '123456'
const saltRounds = 10

bcrypt.hash(password, saltRounds, function(err, hash) {
  if (err) {
    console.error('Error generating hash:', err)
    return
  }
  console.log(`Password: ${password}`)
  console.log(`Bcrypt Hash: ${hash}`)
  
  bcrypt.compare(password, hash, function(err, result) {
    if (err) {
      console.error('Error comparing hash:', err)
      return
    }
    console.log(`Password match: ${result}`)
  })
})
