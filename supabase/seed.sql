-- 範例資料（測試用）
-- 執行方式：在 Supabase Dashboard > SQL Editor 貼上並執行

-- 插入範例公司
INSERT INTO companies (name, description, website, industry, founded_year, location, employee_count, funding_stage, total_funding, last_funding_date, yc_batch) VALUES
('Stripe', '線上支付處理平台，為網路商家提供支付基礎設施', 'https://stripe.com', 'Fintech', 2010, 'San Francisco, CA', '5000-10000', 'Series H', 2200000000, '2023-03-14', 'S09'),
('Airbnb', '線上短期住宿租賃平台', 'https://airbnb.com', 'Travel & Hospitality', 2008, 'San Francisco, CA', '10000+', 'IPO', 6400000000, '2020-04-06', 'W09'),
('Dropbox', '雲端儲存與檔案同步服務', 'https://dropbox.com', 'Cloud Storage', 2007, 'San Francisco, CA', '2000-5000', 'IPO', 1700000000, '2018-03-23', 'S07'),
('Coinbase', '加密貨幣交易所與錢包服務', 'https://coinbase.com', 'Fintech', 2012, 'San Francisco, CA', '5000-10000', 'IPO', 547300000, '2021-04-14', 'S12'),
('DoorDash', '外送平台服務', 'https://doordash.com', 'Food & Delivery', 2013, 'San Francisco, CA', '10000+', 'IPO', 2500000000, '2020-12-09', 'S13'),
('Instacart', '線上雜貨配送服務', 'https://instacart.com', 'Food & Delivery', 2012, 'San Francisco, CA', '5000-10000', 'IPO', 2700000000, '2023-09-19', 'S12'),
('Reddit', '社群論壇與內容分享平台', 'https://reddit.com', 'Social Media', 2005, 'San Francisco, CA', '2000-5000', 'Series F', 1300000000, '2021-08-12', NULL),
('Twitch', '遊戲直播平台', 'https://twitch.tv', 'Gaming & Entertainment', 2011, 'San Francisco, CA', '1000-2000', 'Acquired', 35000000, '2014-08-25', NULL)
ON CONFLICT (id) DO NOTHING;

COMMIT;