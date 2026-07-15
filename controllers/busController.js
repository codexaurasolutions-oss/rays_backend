const Bus = require('../models/Bus');
const Driver = require('../models/Driver');
const { sendNotification } = require('./notificationController');
const { hasTripDeparted, isPastCalendarDate, isTodayDate, normalizeDateOnly } = require('../utils/tripTiming');

exports.createBus = async (req, res, next) => {
  try {
    const { busNumber, name, capacity, seatLayout, from, to, driver, departureTime, startTime, isDaily, weeklyDays, operatingDates } = req.body;
    
    if (!driver) {
      return res.status(400).json({
        success: false,
        message: 'Please assign a driver to the vehicle.'
      });
    }

    const existingBus = await Bus.findOne({ busNumber, from, to, departureTime });
    if (existingBus) {
      return res.status(400).json({
        success: false,
        message: 'A bus with this number already exists on this route and time.'
      });
    }

    const bus = await Bus.create({
      busNumber,
      name,
      capacity,
      seatLayout,
      from,
      to,
      driver: driver || null,
      departureTime,
      startTime,
      isDaily: isDaily !== undefined ? isDaily : false,
      weeklyDays: weeklyDays || [],
      operatingDates: operatingDates || []
    });

    if (driver) {
      await Driver.findByIdAndUpdate(driver, { $addToSet: { assignedBuses: bus._id } });
      await sendNotification(driver, 'Driver', 'system_alert', `You have been assigned to a new bus: ${bus.busNumber} (${bus.name})`);
    }

    res.status(201).json({
      success: true,
      message: 'Bus created successfully',
      data: bus
    });
  } catch (error) {
    next(error);
  }
};

exports.getAllBuses = async (req, res, next) => {
  try {
    const { from, to, isActive, date } = req.query;
    
    const query = {};
    if (from) query.from = from;
    if (to) query.to = to;
    if (isActive !== undefined) query.isActive = isActive === 'true';

    const buses = await Bus.find(query)
      .populate('driver', 'name phone email')
      .sort({ createdAt: -1 });

    let busesWithAvailability = buses;

    if (date) {
      if (isPastCalendarDate(date)) {
        return res.json({
          success: true,
          data: []
        });
      }

      const Seat = require('../models/Seat');
      const startOfDay = normalizeDateOnly(date);
      const endOfDay = new Date(startOfDay);
      endOfDay.setHours(23, 59, 59, 999);
      const filterDepartedToday = isTodayDate(date);

      if (req.query.showAllTimes !== 'true') {
        const dayNames = ['Sun','Mon','Tue','Wed','Thu','Fri','Sat'];
        const dateDayName = dayNames[new Date(date + 'T00:00:00').getDay()];
        busesWithAvailability = busesWithAvailability.filter(bus => {
          // Weekly recurring days
          if (bus.weeklyDays && bus.weeklyDays.length > 0) {
            return bus.weeklyDays.includes(dateDayName);
          }
          // Specific dates
          if (bus.isDaily === true) {
            return bus.operatingDates && bus.operatingDates.includes(date);
          }
          return true;
        });
      }

      busesWithAvailability = await Promise.all(busesWithAvailability.map(async (bus) => {
        const bookedCount = await Seat.countDocuments({
          bus: bus._id,
          tripDate: { $gte: startOfDay, $lte: endOfDay },
          isBooked: true
        });
        const busObj = bus.toObject();
        busObj.availableSeats = Math.max(0, bus.capacity - bookedCount);
        busObj.bookedCount = bookedCount;
        return busObj;
      }));

      if (filterDepartedToday && req.query.showAllTimes !== 'true') {
        busesWithAvailability = busesWithAvailability.filter((bus) =>
          !hasTripDeparted({
            travelDate: startOfDay,
            travelTime: bus.departureTime || bus.startTime,
            bus
          })
        );
      }
    }

    res.json({
      success: true,
      data: busesWithAvailability
    });
  } catch (error) {
    next(error);
  }
};

exports.getBusById = async (req, res, next) => {
  try {
    const bus = await Bus.findById(req.params.id).populate('driver', 'name phone email');
    
    if (!bus) {
      return res.status(404).json({
        success: false,
        message: 'Bus not found'
      });
    }

    res.json({
      success: true,
      data: bus
    });
  } catch (error) {
    next(error);
  }
};

exports.updateBus = async (req, res, next) => {
  try {
    const { busNumber, name, capacity, seatLayout, from, to, driver, isActive, departureTime, startTime, isDaily, operatingDates } = req.body;
    
    if (driver === '' || driver === null) {
      return res.status(400).json({
        success: false,
        message: 'Please assign a driver to the vehicle.'
      });
    }

    const bus = await Bus.findById(req.params.id);
    if (!bus) return res.status(404).json({ success: false, message: 'Bus not found' });
    
    // Check for duplicate bus number on the same route/time (excluding current bus)
    if (busNumber || from || to || departureTime) {
      const checkBusNumber = busNumber || bus.busNumber;
      const checkFrom = from || bus.from;
      const checkTo = to || bus.to;
      const checkTime = departureTime || bus.departureTime;
      
      const existingBus = await Bus.findOne({
        _id: { $ne: bus._id },
        busNumber: checkBusNumber,
        from: checkFrom,
        to: checkTo,
        departureTime: checkTime
      });
      
      if (existingBus) {
        return res.status(400).json({
          success: false,
          message: 'A bus with this number already exists on this route and time.'
        });
      }
    }
    
    const oldDriver = bus.driver;
    
    if (busNumber) bus.busNumber = busNumber;
    if (name) bus.name = name;
    if (capacity) bus.capacity = capacity;
    if (seatLayout) bus.seatLayout = seatLayout;
    if (from) bus.from = from;
    if (to) bus.to = to;
    if (driver !== undefined) bus.driver = driver || null;
    if (isActive !== undefined) bus.isActive = isActive;
    if (departureTime !== undefined) bus.departureTime = departureTime;
    if (startTime !== undefined) bus.startTime = startTime;
    if (isDaily !== undefined) bus.isDaily = isDaily;
    if (operatingDates) bus.operatingDates = operatingDates;

    await bus.save();

    if (driver && oldDriver?.toString() !== driver.toString()) {
      if (oldDriver) {
        await Driver.findByIdAndUpdate(oldDriver, { $pull: { assignedBuses: bus._id } });
      }
      await Driver.findByIdAndUpdate(driver, { $addToSet: { assignedBuses: bus._id } });
      await sendNotification(driver, 'Driver', 'system_alert', `You have been assigned to bus: ${bus.busNumber} (${bus.name})`);
    }

    res.json({
      success: true,
      message: 'Bus updated successfully',
      data: bus
    });
  } catch (error) {
    next(error);
  }
};

exports.deleteBus = async (req, res, next) => {
  try {
    const bus = await Bus.findById(req.params.id);
    
    if (!bus) {
      return res.status(404).json({
        success: false,
        message: 'Bus not found'
      });
    }

    const driverId = bus.driver;
    await bus.deleteOne();

    if (driverId) {
      const Driver = require('../models/Driver');
      await Driver.findByIdAndUpdate(driverId, { $pull: { assignedBuses: bus._id } });
    }

    res.json({
      success: true,
      message: 'Bus deleted successfully'
    });
  } catch (error) {
    next(error);
  }
};

exports.assignDriver = async (req, res, next) => {
  try {
    const { driverId } = req.body;
    
    if (!driverId) {
      return res.status(400).json({
        success: false,
        message: 'Please assign a driver to the vehicle.'
      });
    }

    const bus = await Bus.findById(req.params.id);
    const oldDriver = bus.driver;
    
    bus.driver = driverId || null;
    await bus.save();

    if (oldDriver) {
      await Driver.findByIdAndUpdate(oldDriver, { $pull: { assignedBuses: bus._id } });
    }
    
    if (driverId) {
      await Driver.findByIdAndUpdate(driverId, { $addToSet: { assignedBuses: bus._id } });
      await sendNotification(driverId, 'Driver', 'system_alert', `You have been assigned to bus: ${bus.busNumber} (${bus.name})`);
    }

    res.json({
      success: true,
      message: 'Driver assigned successfully',
      data: bus
    });
  } catch (error) {
    next(error);
  }
};
