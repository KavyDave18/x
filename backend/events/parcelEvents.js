const EventEmitter = require('events');

/**
 * Custom EventEmitter for parcel lifecycle domain events.
 */
class ParcelEmitter extends EventEmitter {}

module.exports = new ParcelEmitter();
