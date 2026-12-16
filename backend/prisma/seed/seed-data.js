
const stores = [
  {
    id: "seed-store-01",
    name: "Beram Fresh Market",
    address: "Dharampeth, Nagpur",
    latitude: 21.1458,
    longitude: 79.0882,
  },
  {
    id: "seed-store-02",
    name: "Green Basket",
    address: "Sitabuldi, Nagpur",
    latitude: 21.1477,
    longitude: 79.0806,
  },
  {
    id: "seed-store-03",
    name: "Daily Needs Hub",
    address: "Manish Nagar, Nagpur",
    latitude: 21.1036,
    longitude: 79.0615,
  },
  {
    id: "seed-store-04",
    name: "Urban Grocery",
    address: "Pratap Nagar, Nagpur",
    latitude: 21.1187,
    longitude: 79.0608,
  },
  {
    id: "seed-store-05",
    name: "Fresh Cart",
    address: "Sadar, Nagpur",
    latitude: 21.1592,
    longitude: 79.0811,
  },
];

const riders = [
  { name: "Aarav Sharma", email: "rider1@beram.com", latitude: 21.1462, longitude: 79.0890 },
  { name: "Ishita Verma", email: "rider2@beram.com", latitude: 21.1481, longitude: 79.0812 },
  { name: "Reyansh Patel", email: "rider3@beram.com", latitude: 21.1042, longitude: 79.0621 },
  { name: "Ananya Singh", email: "rider4@beram.com", latitude: 21.1192, longitude: 79.0614 },
  { name: "Vihaan Gupta", email: "rider5@beram.com", latitude: 21.1598, longitude: 79.0818 },
  { name: "Diya Joshi", email: "rider6@beram.com", latitude: 21.1390, longitude: 79.0750 },
  { name: "Advik Mehta", email: "rider7@beram.com", latitude: 21.1510, longitude: 79.0950 },
  { name: "Myra Shah", email: "rider8@beram.com", latitude: 21.1100, longitude: 79.0700 },
  { name: "Kabir Rao", email: "rider9@beram.com", latitude: 21.1300, longitude: 79.0550 },
  { name: "Sara Khan", email: "rider10@beram.com", latitude: 21.1650, longitude: 79.0900 },
];

const orderStatusCounts = [
  { status: "PLACED", count: 50 },
  { status: "ACCEPTED", count: 40 },
  { status: "RIDER_ASSIGNED", count: 5 },
  { status: "PICKED_UP", count: 5 },
  { status: "DELIVERED", count: 80 },
  { status: "CANCELLED", count: 20 },
];

const customers = [
  "Aanya Deshmukh",
  "Rohan Kulkarni",
  "Meera Joshi",
  "Arjun Nair",
  "Saanvi Patil",
  "Ishaan Rao",
  "Anaya Shah",
  "Vivaan Gupta",
  "Kiara Verma",
  "Atharv Singh",
];

const customerAreas = [
  { address: "Ramdaspeth, Nagpur", latitude: 21.1400, longitude: 79.0800 },
  { address: "Civil Lines, Nagpur", latitude: 21.1530, longitude: 79.0750 },
  { address: "Laxmi Nagar, Nagpur", latitude: 21.1250, longitude: 79.0650 },
  { address: "Bajaj Nagar, Nagpur", latitude: 21.1320, longitude: 79.0600 },
  { address: "Mahal, Nagpur", latitude: 21.1510, longitude: 79.1050 },
  { address: "Wardha Road, Nagpur", latitude: 21.1050, longitude: 79.0750 },
];

module.exports = {
  stores,
  riders,
  orderStatusCounts,
  customers,
  customerAreas,
};
