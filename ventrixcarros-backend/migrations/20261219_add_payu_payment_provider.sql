ALTER TABLE payments
  MODIFY COLUMN provider ENUM('razorpay', 'stripe', 'payu') NOT NULL;
