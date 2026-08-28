const conf = require('@parapet/config')
const name = process.argv[2]
console.log(conf[name] || '')
