const { findVenues } = require('./venues')
if (!process.env.SESSION_SECRET || !process.env.SESSION_SECRET.trim()) {
  throw new Error('Set SESSION_SECRET before starting the local server')
}
const express = require('express')
const port = process.env.PORT || 3001
const { mongoose } = require('./Mongoose')
const bodyParser = require('body-parser')
const session = require('express-session')
const { ObjectID } = require('mongodb')

const { User } = require('./models/User')

const app = express()
app.use(bodyParser.json())
app.use(bodyParser.urlencoded({ extended: true }))

// session middleware
app.use(session({
  secret: process.env.SESSION_SECRET,
  resave: false,
  saveUninitialized: false,
  cookie: {
    maxAge: 600000,
    httpOnly: true
  }
}))

/* ========== MIDDLEWARE ========== */
const authenticate = (req, res, next) => {
  if (req.session.userid) {
    User.findById(req.session.userid)
      .then((user) => {
        if (!user) return res.status(404).send()
        req.user = user
        next()
      })
      .catch((error) => res.status(403).send())
  } else {
    return res.status(403).send()
  }
}

function adminOnly (req, res, next) {
  if (req.user.privilege !== 1) return res.sendStatus(403)
  next()
}

function selfOrAdmin (req, res, next) {
  const target = req.body && req.body._id
  if (target && target !== String(req.user._id) && req.user.privilege !== 1) return res.sendStatus(403)
  next()
}

/* ========== ROUTES ========== */
app.get('/venues', authenticate, async (req, res) => {
  const { status, data } = await findVenues(req.query, process.env, global.fetch)
  if (status !== 200) return res.sendStatus(status)
  res.json(data)
})

app.get('/users/me', authenticate, (req, res) => res.json(req.user))

app.get('/users/logout', (req, res) => {
  req.session.destroy(error => error ? res.sendStatus(500) : res.redirect('/'))
})

app.post('/users', (req, res) => {
  const { username, password, fullName, birthday, location, description, profilePicture } = req.body
  const user = new User({ username, password, privilege: 0, fullName, birthday, location, description, profilePicture })
  user.save()
    .then((result) => res.status(201).send(result))
    .catch((error) => {
      if (error.message === '409') res.status(409).send()
      else res.status(500).send()
    })
})

// get all users
app.get('/users', authenticate, adminOnly, (req, res) => {
  User.find({})
    .then((users) => {
      if (!users) res.status(404).send()
      res.send(users)
    })
    .catch((error) => res.status(500).send())
})

// get users by username or fullName
app.get('/users/:name', authenticate, adminOnly, (req, res) => {
  const name = req.params.name
  User.find({
    $or: [
      { 'username': { $regex: new RegExp(name, 'i') } },
      { 'fullName': { $regex: new RegExp(name, 'i') } }
    ]
  })
    .then((users) => {
      if (!users) res.status(404).send()
      res.send(users)
    })
    .catch((error) => res.status(500).send())
})

app.patch('/users', authenticate, selfOrAdmin, (req, res) => {
  const { username, fullName, password, birthday, location, description, profilePicture } = req.body
  const properties = { username, fullName, birthday, location, description, profilePicture }
  password && (properties.password = User.encryptPassword(password))
  User.findByIdAndUpdate((req.body._id || req.user.id), { $set: properties }, { new: true })
    .then((user) => {
      if (!user) return res.status(404).send()
      else res.send(user)
    })
    .catch((error) => res.status(500).send())
})

app.delete('/users', authenticate, selfOrAdmin, (req, res) => {
  const id = req.body._id || req.user._id // req.body for admin, req.user._id for user
  if (!ObjectID.isValid(id)) {
    return res.status(404).send()
  }

  User.findByIdAndDelete(id)
    .then((user) => {
      if (!user) res.status(400).send()
      else res.send(user)
    })
    .catch((error) => res.status(500).send())
})

app.post('/users/itineraries', authenticate, (req, res) => {
  const id = req.user._id
  if (!ObjectID.isValid(id)) return res.status(404).send()
  const { events, date, location, name } = req.body.itinerary
  User.findByIdAndUpdate(id, { $push: { itineraries: { events, date, location, name } } }, { new: true })
    .then((user) => res.send(user))
    .catch((error) => res.status(500).send())
})

app.delete('/users/itineraries/:id', authenticate, (req, res) => {
  const userId = req.user._id
  const itineraryId = req.params.id
  if (!ObjectID.isValid(itineraryId)) {
    return res.status(404).send()
  }

  User.findByIdAndUpdate(userId, { $pull: { itineraries: { _id: itineraryId } } }, { new: true })
    .then((user) => res.send(user))
    .catch((error) => res.status(500).send())
})

app.patch('/users/itineraries/:id', authenticate, (req, res) => {
  const userId = req.user._id
  const itineraryId = req.params.id
  if (!ObjectID.isValid(itineraryId)) {
    return res.status(404).send()
  }
  const update = {
    'itineraries.$.events': req.body.events,
    'itineraries.$.name': req.body.name
  }
  !req.body.events && delete update['itineraries.$.events']
  !req.body.name && delete update['itineraries.$.name']
  User.findOneAndUpdate({ '_id': userId, 'itineraries._id': itineraryId }, { $set: update }, { new: true })
    .then((user) => {
      if (!user) return res.status(404).send()
      res.send(user)
    })
    .catch((error) => res.status(500).send())
})

/* ========== LOGIN ROUTES ========== */
app.post('/users/login', (req, res) => {
  const { username, password } = req.body
  User.findByUsernamePassword(username, password)
    .then((user) => {
      req.session.userid = user._id
      req.session.username = user.username
      res.send(user)
    })
    .catch((error) => {
      if (error.message.includes('404')) res.status(404).json({})
      else if (error.message.includes('403')) res.status(403).json({})
      else res.status(500).send()
    })
})

app.listen(port, '127.0.0.1', () => console.log(`Listening on port ${port}...`))
