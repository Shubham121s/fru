const express = require("express")
const Driver = require("../models/Driver")
const Route = require("../models/Route")
const Order = require("../models/Order")
const router = express.Router()

// POST run simulation
router.post("/run", async (req, res) => {
  try {
    const { availableDrivers, routeStartTime, maxHoursPerDay } = req.body

    // Validation
    if (!availableDrivers || availableDrivers < 1) {
      return res.status(400).json({
        message: "Number of available drivers must be at least 1",
      })
    }

    if (!routeStartTime || !/^([0-1]?[0-9]|2[0-3]):[0-5][0-9]$/.test(routeStartTime)) {
      return res.status(400).json({
        message: "Route start time must be in HH:MM format",
      })
    }

    if (!maxHoursPerDay || maxHoursPerDay < 1 || maxHoursPerDay > 24) {
      return res.status(400).json({
        message: "Max hours per day must be between 1 and 24",
      })
    }

    // Get all orders and routes
    const orders = await Order.find({ status: "Pending" }).populate("assignedRoute")
    const routes = await Route.find()

    if (orders.length === 0) {
      return res.status(400).json({
        message: "No pending orders found for simulation",
      })
    }

    // Simulation logic
    const simulationResults = await runDeliverySimulation({
      orders,
      routes,
      availableDrivers,
      routeStartTime,
      maxHoursPerDay,
    })

    res.json(simulationResults)
  } catch (error) {
    res.status(500).json({ message: error.message })
  }
})

// Simulation logic function
async function runDeliverySimulation({ orders, routes, availableDrivers, routeStartTime, maxHoursPerDay }) {
  let totalProfit = 0
  let totalFuelCost = 0
  let onTimeDeliveries = 0
  let lateDeliveries = 0
  let totalDeliveries = 0

  // Create virtual drivers for simulation
  const drivers = Array.from({ length: availableDrivers }, (_, i) => ({
    id: i + 1,
    name: `Driver ${i + 1}`,
    currentHours: 0,
    isFatigued: false,
  }))

  // Process each order
  for (const order of orders) {
    const route = order.assignedRoute
    if (!route) continue

    // Find available driver
    const availableDriver = drivers.find((d) => d.currentHours < maxHoursPerDay)
    if (!availableDriver) break // No more available drivers

    // Calculate delivery time
    let deliveryTime = route.baseTimeMinutes

    // Apply driver fatigue rule
    if (availableDriver.currentHours > 8) {
      deliveryTime *= 1.3 // 30% slower
      availableDriver.isFatigued = true
    }

    // Calculate fuel cost
    let fuelCost = route.distanceKm * 5 // Base cost ₹5/km
    if (route.trafficLevel === "High") {
      fuelCost += route.distanceKm * 2 // Additional ₹2/km for high traffic
    }

    // Calculate order profit
    let orderProfit = order.valueRs

    // Apply high-value bonus
    if (order.valueRs > 1000) {
      orderProfit += order.valueRs * 0.1 // 10% bonus
    }

    // Check if delivery is late (assuming base time + 10 minutes is the deadline)
    const isLate = deliveryTime > route.baseTimeMinutes + 10

    if (isLate) {
      orderProfit -= 50 // Late delivery penalty
      lateDeliveries++
    } else {
      onTimeDeliveries++
    }

    // Subtract fuel cost from profit
    orderProfit -= fuelCost

    totalProfit += orderProfit
    totalFuelCost += fuelCost
    totalDeliveries++

    // Update driver hours
    availableDriver.currentHours += deliveryTime / 60 // Convert minutes to hours
  }

  // Calculate efficiency score
  const efficiencyScore = totalDeliveries > 0 ? (onTimeDeliveries / totalDeliveries) * 100 : 0

  return {
    totalProfit: Math.round(totalProfit),
    totalFuelCost: Math.round(totalFuelCost),
    onTimeDeliveries,
    lateDeliveries,
    totalDeliveries,
    efficiencyScore: Math.round(efficiencyScore * 100) / 100,
    driversUsed: drivers.filter((d) => d.currentHours > 0).length,
    fuelCostBreakdown: {
      baseCost: Math.round(totalFuelCost * 0.7),
      trafficSurcharge: Math.round(totalFuelCost * 0.3),
    },
  }
}

module.exports = router
