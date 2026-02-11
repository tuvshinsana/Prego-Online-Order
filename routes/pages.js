const express = require("express");
const path = require("path");

const router = express.Router();
const page = (file) => (req, res) =>
  res.sendFile(path.join(__dirname, "..", "public", file));
const requireStaffPage = (req, res, next) => {
  if (req.session && req.session.staffUser) return next();
  return res.redirect("/staff/login");
};

// Student flow
router.get("/", page("index.html"));
router.get("/order/menu", page("menu.html"));
router.get("/order/menu.html", page("menu.html"));
router.get("/order/cart", page("cart.html"));
router.get("/order/cart.html", page("cart.html"));
router.get("/order/slot", page("slot.html"));
router.get("/order/slot.html", page("slot.html"));
router.get("/order/id", page("id.html"));
router.get("/order/id.html", page("id.html"));
router.get("/order/review", page("review.html"));
router.get("/order/review.html", page("review.html"));
router.get("/order/confirm/:id", page("confirm.html"));


// Staff flow
router.get("/staff/login", page("staff-login.html"));
router.get("/staff", requireStaffPage, (_req, res) => res.redirect("/vendor"));
router.get("/staff/orders", requireStaffPage, (_req, res) => res.redirect("/vendor"));
router.get("/staff/orders/:id", requireStaffPage, (_req, res) => res.redirect("/vendor"));
router.get("/vendor", requireStaffPage, page("staff.html"));
router.get("/vendor.html", requireStaffPage, (_req, res) => res.redirect("/vendor"));
router.get("/vendor/report", requireStaffPage, page("vendor-report.html"));

module.exports = router;
