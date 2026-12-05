#!/usr/bin/env node
/**
 * Local dev mock of the Spargs API (the web app proxies /api -> :8000).
 */
import { createServer, request as httpRequest } from 'node:http'
import { parse } from 'node:url'

const PORT = Number(process.env.PORT || 8000)
const TARGET = { host: '127.0.0.1', port: Number(process.env.API_PORT || 9000) }

const MOCK_DATA = [
  // Spargs Multi-Service: Grocery, Express, Nxiba, Fuel, Homeware placeholders
  ['Spargs Spring Water 500ml', 'spargs-spring-water-500ml', 3, '500ml', 7.99, null],
  ['Spargs Milk 2L', 'spargs-milk-2l', 5, '2L', 19.99, null],
  ['Spargs Bread 700g', 'spargs-bread-700g', 10, '700g', 14.99, null],
  ['Spargs Eggs 12pk', 'spargs-eggs-12pk', 8, '12pk', 34.99, null],
  ['Spargs Fuel Petrol 93', 'spargs-fuel-petrol-93', 0, '1L', 22.50, null],
  ['Spargs Fuel Diesel', 'spargs-fuel-diesel', 0, '1L', 21.00, null],
  ['Spargs Fuel Paraffin', 'spargs-fuel-paraffin', 0, '1L', 18.50, null],
  ['Spargs Nxiba T-Shirt', 'spargs-nxiba-tshirt', 2, 'S/M/L', 120.00, null],
  ['Spargs Express Pie', 'spargs-express-pie', 15, '1pc', 15.99, null],
  ['Spargs Homeware Plate', 'spargs-homeware-plate', 4, '1pc', 45.00, null],
]

const server = createServer((req, res) => {
  const url = parse(req.url!, true)
  const path = url.pathname || '/'

  // Mock endpoints for Spargs Multi-Service
  if (path === '/api/mock/products') {
    res.writeHead(200, { 'Content-Type': 'application/json' })
    res.end(JSON.stringify(MOCK_DATA))
    return
  }

  if (path === '/api/mock/stores') {
    res.writeHead(200, { 'Content-Type': 'application/json' })
    res.end(JSON.stringify([
      { id: 1, name: 'Spargs Kokstad Hub', slug: 'kokstad', address: 'Main St, Kokstad', latitude: -30.34, longitude: 29.78, phone: '039 727 0000', image: null, is_open: true, services: ['grocery', 'express', 'nxiba', 'fuel'] },
      { id: 2, name: 'Spargs Mthatha', slug: 'mthatha', address: 'Church St, Mthatha', latitude: -31.5889, longitude: 28.7844, phone: '047 531 0000', image: null, is_open: false, services: ['grocery', 'express'] },
      { id: 3, name: 'Spargs Beacon Bay', slug: 'beacon-bay', address: 'Beacon Bay, East London', latitude: -32.9981, longitude: 27.8895, phone: '043 726 0000', image: null, is_open: false, services: ['grocery', 'express', 'nxiba'] },
    ]))
    return
  }

  // Proxy fallback
  const options = {
    host: TARGET.host,
    port: TARGET.port,
    path: path,
    method: req.method,
    headers: { ...req.headers, host: TARGET.host }
  }

  const proxyReq = httpRequest(options, (proxyRes) => {
    res.writeHead(proxyRes.statusCode!, proxyRes.headers)
    proxyRes.pipe(res, { end: true })
  })

  req.pipe(proxyReq)
})

server.listen(PORT, () => {
  console.log(`Spargs Mock API listening on http://localhost:${PORT}`)
})
