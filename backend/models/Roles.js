const mongoose = require('mongoose')

const rolesSchema = new mongoose.Schema({
  roles: {
    type: Object,
    required: true
  }
}, { timestamps: true })

module.exports = mongoose.model('Roles', rolesSchema)