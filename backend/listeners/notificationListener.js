const parcelEvents = require('../events/parcelEvents');

/**
 * Simulates an asynchronous 2-second SMS notification when a parcel is booked.
 * Catches and logs any error so background failures never crash the server.
 */
parcelEvents.on('parcel-booked', async ({ trackingId, destinationCity, email }) => {
  try {
    console.log(
      `[NOTIFY] start | ${new Date().toISOString()} | trackingId=${trackingId} | destination=${destinationCity} | email=${email}`
    );

    await new Promise((resolve) => setTimeout(resolve, 2000));

    console.log(
      `[NOTIFY] done  | ${new Date().toISOString()} | trackingId=${trackingId} | SMS confirmation sent`
    );
  } catch (err) {
    console.error(`[NOTIFY] error | ${new Date().toISOString()} |`, err.message);
  }
});

parcelEvents.on('error', (err) => {
  console.error(`[NOTIFY] emitter error | ${new Date().toISOString()} |`, err.message);
});
