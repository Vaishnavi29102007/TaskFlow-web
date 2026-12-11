const mongoose = require('mongoose');

let listenersAttached = false;

/**
 * Safely encode unencoded '@' or ':' characters in the password portion of a MongoDB URI.
 * Prevents URI parsing errors like `querySrv ENOTFOUND _mongodb._tcp.<password-part>`.
 */
const normalizeMongoUri = (rawUri) => {
  const trimmed = String(rawUri || '').trim();
  const schemeIdx = trimmed.indexOf('://');
  if (schemeIdx === -1) return { uri: trimmed, warned: false };

  const afterScheme = trimmed.slice(schemeIdx + 3);
  const slashIdx = afterScheme.indexOf('/');
  const authority = slashIdx === -1 ? afterScheme : afterScheme.slice(0, slashIdx);
  const rest = slashIdx === -1 ? '' : afterScheme.slice(slashIdx);

  const lastAt = authority.lastIndexOf('@');
  if (lastAt === -1) return { uri: trimmed, warned: false };

  const userInfo = authority.slice(0, lastAt);
  const host = authority.slice(lastAt + 1);
  const firstColon = userInfo.indexOf(':');
  if (firstColon === -1) return { uri: trimmed, warned: false };

  const username = userInfo.slice(0, firstColon);
  const password = userInfo.slice(firstColon + 1);

  if (password.includes('@') || password.includes(':')) {
    const encodedPassword = encodeURIComponent(password);
    const fixedUri = `${trimmed.slice(0, schemeIdx + 3)}${username}:${encodedPassword}@${host}${rest}`;
    return { uri: fixedUri, warned: true };
  }

  return { uri: trimmed, warned: false };
};

/**
 * Connect to MongoDB Atlas (or local MongoDB) using MONGODB_URI.
 * Explicitly targets the TaskFlowDB database via Mongoose dbName option.
 */
const connectDB = async () => {
  const rawUri = process.env.MONGODB_URI || process.env.MONGO_URI;

  if (!rawUri || rawUri.includes('YOUR_MONGODB_ATLAS_CONNECTION_STRING')) {
    console.error(
      'MongoDB connection error: MONGODB_URI is not configured in backend/.env.'
    );
    return false;
  }

  // Fail fast instead of buffering Mongoose operations for 10,000ms when disconnected
  mongoose.set('bufferCommands', false);

  const { uri, warned } = normalizeMongoUri(rawUri);
  if (warned) {
    console.warn(
      'Warning: MONGODB_URI password contained unencoded special characters (such as "@"). Please URL-encode special characters (e.g. "@" -> "%40") in backend/.env.'
    );
  }

  if (!listenersAttached) {
    listenersAttached = true;
    mongoose.connection.on('connected', () => {
      console.log('Mongoose connection state: connected');
    });
    mongoose.connection.on('error', (err) => {
      console.error(`MongoDB runtime error: ${err.message}`);
    });
    mongoose.connection.on('disconnected', () => {
      console.warn('MongoDB disconnected.');
    });
  }

  try {
    const conn = await mongoose.connect(uri, {
      dbName: 'TaskFlowDB',
      serverSelectionTimeoutMS: 10000,
    });
    console.log(
      `MongoDB connected successfully: host=${conn.connection.host}, database=${conn.connection.name}`
    );
    return true;
  } catch (error) {
    console.error(`MongoDB connection failed: ${error.message}`);
    if (/bad auth|authentication failed/i.test(error.message)) {
      console.error(
        'Hint: Verify your MongoDB Atlas database username and password under Atlas -> Database Access, and URL-encode special characters in backend/.env.'
      );
    } else if (/ENOTFOUND|querySrv/i.test(error.message)) {
      console.error(
        'Hint: Verify your MongoDB Atlas cluster hostname and ensure special characters in the password (like "@") are URL-encoded as "%40".'
      );
    } else if (/ServerSelectionError|timed out|whitelist|IP/i.test(error.message)) {
      console.error(
        'Hint: Verify your IP address is allowed in MongoDB Atlas -> Network Access (e.g., Add Current IP or 0.0.0.0/0 for dev).'
      );
    }
    return false;
  }
};

module.exports = connectDB;
