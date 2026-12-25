-- The server adds this column on start; this file is for running it by hand.
ALTER TABLE subscriptions ADD COLUMN custom_price DECIMAL(10,2) NULL DEFAULT NULL;
