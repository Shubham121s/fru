"use client"

import { useState } from "react"
import { simulationAPI } from "../services/api"
import { PlayIcon, ClockIcon, TruckIcon, CurrencyRupeeIcon } from "@heroicons/react/24/outline"
import toast from "react-hot-toast"

const Simulation = () => {
  const [simulationParams, setSimulationParams] = useState({
    availableDrivers: 3,
    routeStartTime: "09:00",
    maxHoursPerDay: 8,
  })
  const [results, setResults] = useState(null)
  const [loading, setLoading] = useState(false)
  const [hasRun, setHasRun] = useState(false)

  const handleInputChange = (e) => {
    const { name, value } = e.target
    setSimulationParams((prev) => ({
      ...prev,
      [name]: name === "availableDrivers" || name === "maxHoursPerDay" ? Number.parseInt(value) || 0 : value,
    }))
  }

  const runSimulation = async (e) => {
    e.preventDefault()
    setLoading(true)

    try {
      // Validate inputs
      if (simulationParams.availableDrivers < 1) {
        toast.error("Number of available drivers must be at least 1")
        return
      }

      if (simulationParams.maxHoursPerDay < 1 || simulationParams.maxHoursPerDay > 24) {
        toast.error("Max hours per day must be between 1 and 24")
        return
      }

      const response = await simulationAPI.run(simulationParams)
      const simulationResults = response.data

      setResults(simulationResults)
      setHasRun(true)

      // Save to localStorage for dashboard
      localStorage.setItem("lastSimulation", JSON.stringify(simulationResults))

      toast.success("Simulation completed successfully!")
    } catch (error) {
      console.error("Simulation error:", error)
      const message = error.response?.data?.message || "Simulation failed"
      toast.error(message)
    } finally {
      setLoading(false)
    }
  }

  const resetSimulation = () => {
    setResults(null)
    setHasRun(false)
    setSimulationParams({
      availableDrivers: 3,
      routeStartTime: "09:00",
      maxHoursPerDay: 8,
    })
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-3xl font-bold text-gray-900">Delivery Simulation</h1>
        <p className="text-gray-600 mt-1">Configure and run delivery simulations to optimize operations</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Simulation Form */}
        <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
          <h2 className="text-xl font-semibold text-gray-900 mb-4">Simulation Parameters</h2>

          <form onSubmit={runSimulation} className="space-y-4">
            {/* Available Drivers */}
            <div>
              <label htmlFor="availableDrivers" className="block text-sm font-medium text-gray-700 mb-1">
                Number of Available Drivers
              </label>
              <input
                type="number"
                id="availableDrivers"
                name="availableDrivers"
                min="1"
                max="20"
                value={simulationParams.availableDrivers}
                onChange={handleInputChange}
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-primary-500"
                required
              />
              <p className="text-xs text-gray-500 mt-1">Enter the number of drivers available for deliveries (1-20)</p>
            </div>

            {/* Route Start Time */}
            <div>
              <label htmlFor="routeStartTime" className="block text-sm font-medium text-gray-700 mb-1">
                Route Start Time
              </label>
              <input
                type="time"
                id="routeStartTime"
                name="routeStartTime"
                value={simulationParams.routeStartTime}
                onChange={handleInputChange}
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-primary-500"
                required
              />
              <p className="text-xs text-gray-500 mt-1">Set the time when delivery routes should start</p>
            </div>

            {/* Max Hours Per Day */}
            <div>
              <label htmlFor="maxHoursPerDay" className="block text-sm font-medium text-gray-700 mb-1">
                Max Hours Per Driver Per Day
              </label>
              <input
                type="number"
                id="maxHoursPerDay"
                name="maxHoursPerDay"
                min="1"
                max="24"
                value={simulationParams.maxHoursPerDay}
                onChange={handleInputChange}
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-primary-500"
                required
              />
              <p className="text-xs text-gray-500 mt-1">Maximum working hours per driver (1-24 hours)</p>
            </div>

            {/* Action Buttons */}
            <div className="flex space-x-3 pt-4">
              <button
                type="submit"
                disabled={loading}
                className="flex-1 bg-primary-600 hover:bg-primary-700 disabled:bg-primary-400 text-white px-4 py-2 rounded-lg font-medium transition-colors flex items-center justify-center space-x-2"
              >
                {loading ? (
                  <>
                    <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white"></div>
                    <span>Running...</span>
                  </>
                ) : (
                  <>
                    <PlayIcon className="w-4 h-4" />
                    <span>Run Simulation</span>
                  </>
                )}
              </button>

              {hasRun && (
                <button
                  type="button"
                  onClick={resetSimulation}
                  className="px-4 py-2 border border-gray-300 text-gray-700 rounded-lg font-medium hover:bg-gray-50 transition-colors"
                >
                  Reset
                </button>
              )}
            </div>
          </form>

          {/* Business Rules Info */}
          <div className="mt-6 p-4 bg-blue-50 rounded-lg">
            <h3 className="text-sm font-medium text-blue-900 mb-2">Business Rules Applied</h3>
            <ul className="text-xs text-blue-800 space-y-1">
              <li>• Late Delivery Penalty: ₹50 for deliveries exceeding base time + 10 minutes</li>
              <li>• Driver Fatigue Rule: 30% speed decrease after 8 hours of work</li>
              <li>• High-Value Bonus: 10% bonus for orders &gt; ₹1000</li>
              <li>• Fuel Cost: ₹5/km base cost + ₹2/km for high traffic routes</li>
            </ul>
          </div>
        </div>

        {/* Results Display */}
        <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
          <h2 className="text-xl font-semibold text-gray-900 mb-4">Simulation Results</h2>

          {!hasRun ? (
            <div className="text-center py-12">
              <PlayIcon className="w-16 h-16 text-gray-300 mx-auto mb-4" />
              <p className="text-gray-500">Run a simulation to see results here</p>
            </div>
          ) : loading ? (
            <div className="text-center py-12">
              <div className="animate-spin rounded-full h-16 w-16 border-b-2 border-primary-600 mx-auto mb-4"></div>
              <p className="text-gray-500">Running simulation...</p>
            </div>
          ) : results ? (
            <div className="space-y-6">
              {/* Key Metrics */}
              <div className="grid grid-cols-2 gap-4">
                <div className="text-center p-4 bg-green-50 rounded-lg">
                  <CurrencyRupeeIcon className="w-8 h-8 text-green-600 mx-auto mb-2" />
                  <p className="text-2xl font-bold text-green-600">₹{results.totalProfit.toLocaleString()}</p>
                  <p className="text-sm text-green-700">Total Profit</p>
                </div>
                <div className="text-center p-4 bg-blue-50 rounded-lg">
                  <ClockIcon className="w-8 h-8 text-blue-600 mx-auto mb-2" />
                  <p className="text-2xl font-bold text-blue-600">{results.efficiencyScore}%</p>
                  <p className="text-sm text-blue-700">Efficiency Score</p>
                </div>
              </div>

              {/* Delivery Performance */}
              <div>
                <h3 className="text-lg font-medium text-gray-900 mb-3">Delivery Performance</h3>
                <div className="grid grid-cols-3 gap-4">
                  <div className="text-center p-3 bg-gray-50 rounded-lg">
                    <p className="text-xl font-bold text-gray-900">{results.totalDeliveries}</p>
                    <p className="text-sm text-gray-600">Total Deliveries</p>
                  </div>
                  <div className="text-center p-3 bg-green-50 rounded-lg">
                    <p className="text-xl font-bold text-green-600">{results.onTimeDeliveries}</p>
                    <p className="text-sm text-green-700">On Time</p>
                  </div>
                  <div className="text-center p-3 bg-red-50 rounded-lg">
                    <p className="text-xl font-bold text-red-600">{results.lateDeliveries}</p>
                    <p className="text-sm text-red-700">Late</p>
                  </div>
                </div>
              </div>

              {/* Resource Utilization */}
              <div>
                <h3 className="text-lg font-medium text-gray-900 mb-3">Resource Utilization</h3>
                <div className="grid grid-cols-2 gap-4">
                  <div className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                    <div className="flex items-center space-x-2">
                      <TruckIcon className="w-5 h-5 text-gray-600" />
                      <span className="text-sm text-gray-700">Drivers Used</span>
                    </div>
                    <span className="font-bold text-gray-900">
                      {results.driversUsed} / {simulationParams.availableDrivers}
                    </span>
                  </div>
                  <div className="flex items-center justify-between p-3 bg-orange-50 rounded-lg">
                    <div className="flex items-center space-x-2">
                      <CurrencyRupeeIcon className="w-5 h-5 text-orange-600" />
                      <span className="text-sm text-orange-700">Fuel Cost</span>
                    </div>
                    <span className="font-bold text-orange-900">₹{results.totalFuelCost.toLocaleString()}</span>
                  </div>
                </div>
              </div>

              {/* Fuel Cost Breakdown */}
              {results.fuelCostBreakdown && (
                <div>
                  <h3 className="text-lg font-medium text-gray-900 mb-3">Fuel Cost Breakdown</h3>
                  <div className="space-y-2">
                    <div className="flex justify-between items-center p-2 bg-gray-50 rounded">
                      <span className="text-sm text-gray-700">Base Cost</span>
                      <span className="font-medium">₹{results.fuelCostBreakdown.baseCost.toLocaleString()}</span>
                    </div>
                    <div className="flex justify-between items-center p-2 bg-gray-50 rounded">
                      <span className="text-sm text-gray-700">Traffic Surcharge</span>
                      <span className="font-medium">
                        ₹{results.fuelCostBreakdown.trafficSurcharge.toLocaleString()}
                      </span>
                    </div>
                  </div>
                </div>
              )}

              {/* Performance Insights */}
              <div className="p-4 bg-yellow-50 rounded-lg">
                <h3 className="text-sm font-medium text-yellow-900 mb-2">Performance Insights</h3>
                <ul className="text-xs text-yellow-800 space-y-1">
                  {results.efficiencyScore >= 90 && (
                    <li>• Excellent efficiency! Your delivery operations are optimized.</li>
                  )}
                  {results.efficiencyScore < 90 && results.efficiencyScore >= 70 && (
                    <li>• Good efficiency. Consider optimizing routes to reduce late deliveries.</li>
                  )}
                  {results.efficiencyScore < 70 && (
                    <li>• Efficiency needs improvement. Review driver allocation and route planning.</li>
                  )}
                  {results.driversUsed === simulationParams.availableDrivers && (
                    <li>• All available drivers were utilized. Consider adding more drivers for peak times.</li>
                  )}
                  {results.lateDeliveries > results.onTimeDeliveries && (
                    <li>• High late delivery rate. Review route planning and driver schedules.</li>
                  )}
                </ul>
              </div>
            </div>
          ) : (
            <div className="text-center py-12">
              <p className="text-red-500">Failed to load simulation results</p>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}

export default Simulation
