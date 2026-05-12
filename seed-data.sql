-- ============================================================
-- LoanCore360 — minimal seed data for local development.
--
-- HOW TO USE
--   1. Make sure all backend services have started at least once
--      (so Hibernate has created the schema).
--   2. Open MySQL Workbench → File → Run SQL Script → pick this file.
--      OR copy-paste the blocks into a query tab.
--
-- WHAT THIS DOES
--   - Wipes existing seed data so re-running it is safe.
--   - Creates 1 sample loan product with an interest rule.
--   - Creates 1 sample customer linked to user_id = 1 (your admin).
--   - Does NOT touch identity_db.users — you already register
--     your admin via the /register UI.
--
-- AFTER RUNNING
--   - admin / admin (registered via UI) → admin dashboard
--   - The "Personal Loan" product will appear in the products list
--   - The "Demo Customer" will appear in the branch officer's customer list
-- ============================================================


-- ────────────────────────────────────────────────────────────
-- product_db
-- ────────────────────────────────────────────────────────────
USE product_db;

-- Clean previous seed (so re-running is idempotent)
DELETE FROM InterestRule WHERE ProductID IN (SELECT ProductID FROM LoanProduct WHERE Name = 'Personal Loan — Demo');
DELETE FROM ChargeRule   WHERE ProductID IN (SELECT ProductID FROM LoanProduct WHERE Name = 'Personal Loan — Demo');
DELETE FROM LoanProduct  WHERE Name = 'Personal Loan — Demo';

-- 1 active product
INSERT INTO LoanProduct
    (Name,                    Category,   MinAmount, MaxAmount,  MinTenure, MaxTenure, InterestMethod, Status,   IsDeleted)
VALUES
    ('Personal Loan — Demo',  'TermLoan', 50000.00,  1000000.00, 6,         60,        'Reducing',     'ACTIVE', 0);

SET @productId = LAST_INSERT_ID();

-- One interest rule (currently active = EffectiveTo is NULL)
INSERT INTO InterestRule (ProductID, Rate,  EffectiveFrom, EffectiveTo, IsDeleted)
VALUES                   (@productId, 12.50, CURDATE(),    NULL,        0);

-- One processing-fee charge rule
INSERT INTO ChargeRule (ProductID, ChargeType,   Amount,  Mode,    IsDeleted)
VALUES                 (@productId, 'Processing', 1.00,    'Percent', 0);


-- ────────────────────────────────────────────────────────────
-- loan_app_mngmt_db (customers + applications live here)
-- ────────────────────────────────────────────────────────────
USE loan_app_mngmt_db;

-- Clean previous seed
DELETE FROM loan_document   WHERE application_id IN (SELECT application_id FROM loan_application WHERE remarks LIKE '%[seed]%');
DELETE FROM loan_application WHERE remarks LIKE '%[seed]%';
DELETE FROM customer         WHERE name LIKE 'Demo %';

-- 1 demo customer
-- NOTE: contactInfo is UNIQUE. Change the email if you re-seed with different data.
INSERT INTO customer
    (name,           dob,          contactInfo,         kycStatus,  segment, customer_status, user_id)
VALUES
    ('Demo Customer','1990-01-15', 'demo@customer.com', 'VERIFIED', 'RETAIL','ACTIVE',         NULL);


-- ────────────────────────────────────────────────────────────
-- Verify
-- ────────────────────────────────────────────────────────────
SELECT '--- Products ---' AS info;
SELECT ProductID, Name, Category, Status, MinAmount, MaxAmount FROM product_db.LoanProduct WHERE IsDeleted = 0;

SELECT '--- Interest rules ---' AS info;
SELECT ir.RuleID, lp.Name, ir.Rate, ir.EffectiveFrom FROM product_db.InterestRule ir
JOIN product_db.LoanProduct lp ON lp.ProductID = ir.ProductID WHERE ir.IsDeleted = 0;

SELECT '--- Customers ---' AS info;
SELECT customerId, name, kycStatus, segment, customer_status FROM loan_app_mngmt_db.customer;
