-- Seed data matching the frontend's mockup (frontend/lib/api.ts) so the UI
-- renders real content the first time `docker compose up` is run.
-- Runs after 001_initial.sql and 002_features.sql.
--
-- Idempotent: every INSERT uses ON CONFLICT DO NOTHING and fixed UUIDs so
-- re-running against a partially-seeded DB is safe.

-- ---------------------------------------------------------------------------
-- Dev user (single shared account for Phase 1 local dev; Supabase later)
-- ---------------------------------------------------------------------------
INSERT INTO user_profiles (id, handle, nickname, nationality, bio, is_creator)
VALUES
  ('00000000-0000-0000-0000-000000000001', '@cctin', 'CCTin', 'TW', '', true)
ON CONFLICT (id) DO NOTHING;


-- ---------------------------------------------------------------------------
-- Creators (9 mocks from frontend)
-- ---------------------------------------------------------------------------
INSERT INTO creators (id, handle, display_name, bio, country_code, avatar_color, banner_color, like_count)
VALUES
  ('10000000-0000-0000-0000-000000000001', 'mindtita',     'มายด์ ทิตา',
   'ไลฟ์สไตล์ในไต้หวัน 🇹🇭🇹🇼 | ทำงาน ใช้ชีวิต แชร์ประสบการณ์ | DM สอบถามได้เลยนะคะ',
   'TH', 'bg-orange-400', 'from-orange-300 to-pink-400', 8300),
  ('10000000-0000-0000-0000-000000000002', 'linchi',        'Nguyễn Linh',
   'Chia sẻ cuộc sống ở Đài Loan 🇻🇳🇹🇼 | Ẩm thực, du lịch, tips sinh viên | Inbox nếu cần hỗ trợ nhé!',
   'VN', 'bg-red-400',    'from-red-300 to-yellow-400', 5200),
  ('10000000-0000-0000-0000-000000000003', 'rizkipratama', 'Rizki Pratama',
   'Kehidupan TKI di Taiwan 🇮🇩🇹🇼 | Berbagi info kerja, hidup, dan kultur | Follow untuk konten harian!',
   'ID', 'bg-green-500',  'from-green-400 to-teal-500', 15800),
  ('10000000-0000-0000-0000-000000000004', 'nongfah',       'Nong Fah 🌸',
   '研究所在讀 🎓 每晚 8–11 開 Zoom 陪讀直播，已陪 200+ 泰國學生準備考試。歡迎一起讀書！📚',
   'TH', 'bg-orange-400', 'from-orange-200 to-pink-300', 890),
  ('10000000-0000-0000-0000-000000000005', 'linhvoice',     'Linh Nguyễn 💬',
   '來台灣 3 年，最懂異鄉打拼的孤獨。每晚 10:30 陪你說說話，越南語/中文都可以 🌙',
   'VN', 'bg-red-400',    'from-red-200 to-rose-400', 2100),
  ('10000000-0000-0000-0000-000000000006', 'miguel',        'Miguel Santos ✈️',
   'Living in Taiwan for 5 years 🇵🇭🇹🇼 | Helping Filipinos travel & explore Taiwan | Custom itinerary planner',
   'PH', 'bg-blue-500',   'from-blue-300 to-cyan-400', 3400),
  ('10000000-0000-0000-0000-000000000007', 'dewi',          'Dewi Rahayu 💼',
   '法律所在讀，專攻台灣勞動法。幫助印尼移工了解在台權益，初次諮詢免費 ⚖️',
   'ID', 'bg-green-500',  'from-emerald-300 to-green-500', 5600),
  ('10000000-0000-0000-0000-000000000008', 'arisa',         'Arisa 💕',
   'สวัสดีค่ะ 🌸 提供溫柔日常陪伴服務。每天早安晚安，讓你感受被在乎的感覺。尊重界線，真誠陪伴 🤍',
   'TH', 'bg-pink-400',   'from-pink-200 to-rose-300', 7300),
  ('10000000-0000-0000-0000-000000000009', 'hung',          'Trần Văn Hùng 🍜',
   'Xin chào! 在台越南廚師 🍜 每週六下午 2 點直播越南料理課，包教會！報名附贈食譜 PDF 📩',
   'VN', 'bg-yellow-500', 'from-yellow-300 to-orange-400', 3180)
ON CONFLICT (handle) DO NOTHING;


-- ---------------------------------------------------------------------------
-- Subscription plans
-- ---------------------------------------------------------------------------
INSERT INTO subscription_plans (creator_id, slug, name, price, currency, perks, sort_order)
VALUES
  -- mindtita
  ('10000000-0000-0000-0000-000000000001', 'mt-free',    '免費訂閱',  0,   'TWD', ARRAY['看公開內容'], 0),
  ('10000000-0000-0000-0000-000000000001', 'mt-basic',   '基本方案', 99,   'TWD', ARRAY['所有貼文','每月獨家日記'], 1),
  ('10000000-0000-0000-0000-000000000001', 'mt-support', '支持方案', 299,  'TWD', ARRAY['所有貼文','優先私訊回覆','每月直播'], 2),
  ('10000000-0000-0000-0000-000000000001', 'mt-vip',     'VIP 方案', 599,  'TWD', ARRAY['所有福利','一對一視訊','生日賀卡'], 3),
  -- linchi
  ('10000000-0000-0000-0000-000000000002', 'lc-free',    '免費訂閱',  0,   'TWD', ARRAY['看公開內容'], 0),
  ('10000000-0000-0000-0000-000000000002', 'lc-basic',   '基本方案', 149,  'TWD', ARRAY['所有貼文','食譜下載'], 1),
  ('10000000-0000-0000-0000-000000000002', 'lc-premium', '進階方案', 399,  'TWD', ARRAY['所有貼文','優先私訊','每月問答直播'], 2),
  -- rizkipratama
  ('10000000-0000-0000-0000-000000000003', 'rp-free',    '免費訂閱',  0,   'TWD', ARRAY['看公開內容'], 0),
  ('10000000-0000-0000-0000-000000000003', 'rp-basic',   '一般方案', 99,   'TWD', ARRAY['所有貼文'], 1),
  ('10000000-0000-0000-0000-000000000003', 'rp-premium', '進階方案', 249,  'TWD', ARRAY['所有貼文','獨家內容','每週問答'], 2),
  ('10000000-0000-0000-0000-000000000003', 'rp-super',   '超級粉絲', 499,  'TWD', ARRAY['所有福利','優先私訊','每月直播','周邊禮品'], 3),
  -- nongfah
  ('10000000-0000-0000-0000-000000000004', 'nf-free',    '免費訂閱',  0,   'TWD', ARRAY['看公開文章'], 0),
  ('10000000-0000-0000-0000-000000000004', 'nf-study',   '陪讀方案', 150,  'TWD', ARRAY['每月無限陪讀直播','學習筆記分享','泰語學習 tips'], 1),
  -- linhvoice
  ('10000000-0000-0000-0000-000000000005', 'lv-free',    '免費訂閱',  0,   'TWD', ARRAY['看公開貼文'], 0),
  ('10000000-0000-0000-0000-000000000005', 'lv-chat',    '陪聊月訂', 1200, 'TWD', ARRAY['每晚 30 分鐘 LINE 聊天','無限次留言回覆','每月專屬語音訊息'], 1),
  -- miguel
  ('10000000-0000-0000-0000-000000000006', 'mg-free',    'Free Follow', 0,'TWD', ARRAY['Public posts'], 0),
  ('10000000-0000-0000-0000-000000000006', 'mg-plan',    'Travel Plan', 500, 'TWD', ARRAY['客製行程規劃（3天）','訂房建議','美食清單 PDF'], 1),
  -- dewi
  ('10000000-0000-0000-0000-000000000007', 'dw-free',    '免費訂閱',  0,   'TWD', ARRAY['看公開文章','初次 20 分鐘免費諮詢'], 0),
  ('10000000-0000-0000-0000-000000000007', 'dw-legal',   '諮詢方案', 800,  'TWD', ARRAY['每月 3 次諮詢','文件翻譯（印尼語↔中文）','申訴書協助'], 1),
  -- arisa
  ('10000000-0000-0000-0000-000000000008', 'ar-free',      '免費訂閱',  0,   'TWD', ARRAY['看公開貼文'], 0),
  ('10000000-0000-0000-0000-000000000008', 'ar-companion', '陪伴方案', 1800,'TWD', ARRAY['每天早安晚安訊息','每晚 30 分鐘 LINE 聊天','每月專屬語音訊息','限額 20 人'], 1),
  -- hung
  ('10000000-0000-0000-0000-000000000009', 'hg-free',    '免費訂閱',  0,   'TWD', ARRAY['看公開貼文'], 0),
  ('10000000-0000-0000-0000-000000000009', 'hg-cook',    '料理課方案', 300,'TWD', ARRAY['每週六直播料理課','食譜 PDF 下載','食材採購清單'], 1)
ON CONFLICT (creator_id, slug) DO NOTHING;


-- ---------------------------------------------------------------------------
-- Creator posts — native articles only.
-- ---------------------------------------------------------------------------
INSERT INTO creator_posts (
    id, creator_id, title, body, audience,
    like_count, save_count, tip_count, view_count_label, published_at
) VALUES
  ('20000000-0000-0000-0000-000000000002', '10000000-0000-0000-0000-000000000001',
   '【訂閱限定】台灣打工申請完整教學 2026',
   '從簽證申請到找工作的每個步驟，詳細說明。包含最新 2026 年規定、常見問題解答、以及我的親身經驗分享...',
   'subscribers', 240, 180, 35, '890', NOW() - INTERVAL '26 hours'),

  ('20000000-0000-0000-0000-000000000005', '10000000-0000-0000-0000-000000000002',
   '【限定】Hướng dẫn xin visa Đài Loan 2026',
   'Tất cả những gì bạn cần biết để xin visa làm việc ở Đài Loan. Bao gồm các loại visa, điều kiện, hồ sơ cần chuẩn bị...',
   'subscribers', 390, 260, 22, '1.5K', NOW() - INTERVAL '2 days'),

  ('20000000-0000-0000-0000-000000000007', '10000000-0000-0000-0000-000000000003',
   '【Member Only】Panduan kirim uang ke Indonesia',
   'Bank mana yang paling murah untuk transfer ke Indonesia? Saya sudah coba 5 bank dan ini hasilnya...',
   'subscribers', 580, 420, 67, '2.1K', NOW() - INTERVAL '36 hours'),

  ('20000000-0000-0000-0000-000000000009', '10000000-0000-0000-0000-000000000004',
   '【陪讀直播】本週主題：考前衝刺週',
   'สวัสดีทุกคนค่ะ！本週陪讀直播主題是「考前衝刺週」🔥 週一到週五，晚上 8–11 點。使用 Zoom 進行，連結在訂閱頻道內 🔗 歡迎第一次來的同學！',
   'public', 134, 67, 18, '1.1K', NOW() - INTERVAL '3 hours'),
  ('20000000-0000-0000-0000-00000000000a', '10000000-0000-0000-0000-000000000004',
   '【訂閱限定】台灣研究所申請完整攻略 2026',
   '申請台灣研究所的每個步驟，從選校到備審資料，完整說明。包含推薦學校排名與科系選擇、備審資料怎麼寫、推薦信怎麼拿、面試準備技巧、獎學金申請管道。',
   'subscribers', 89, 210, 34, '430', NOW() - INTERVAL '2 days'),
  ('20000000-0000-0000-0000-00000000000b', '10000000-0000-0000-0000-000000000004',
   '在台泰國學生必看：健保怎麼辦、看病流程全攻略',
   '很多剛來的學生都不知道怎麼使用台灣的健保，這篇幫你整理清楚！學生健保費用：每個月約 $749 台幣。看病流程：先去診所，出示健保卡 + 學生證，掛號費約 $150–300。',
   'public', 287, 445, 52, '3.8K', NOW() - INTERVAL '5 days')
ON CONFLICT (id) DO NOTHING;


-- ---------------------------------------------------------------------------
-- Conversations (between dev user and creators) + messages
-- ---------------------------------------------------------------------------
INSERT INTO conversations (id, user_id, participant_creator_id, is_priority, last_message_at)
VALUES
  ('30000000-0000-0000-0000-000000000001',
   '00000000-0000-0000-0000-000000000001',
   '10000000-0000-0000-0000-000000000001',
   true,  NOW() - INTERVAL '10 minutes'),
  ('30000000-0000-0000-0000-000000000002',
   '00000000-0000-0000-0000-000000000001',
   '10000000-0000-0000-0000-000000000003',
   true,  NOW() - INTERVAL '2 hours'),
  ('30000000-0000-0000-0000-000000000003',
   '00000000-0000-0000-0000-000000000001',
   '10000000-0000-0000-0000-000000000002',
   false, NOW() - INTERVAL '1 day')
ON CONFLICT (user_id, participant_creator_id) DO NOTHING;


INSERT INTO messages (conversation_id, sender_type, body, sent_at, is_read)
VALUES
  -- conv-1 (mindtita)
  ('30000000-0000-0000-0000-000000000001', 'creator', 'สวัสดีค่ะ! ขอบคุณที่ติดตามนะคะ 🙏', NOW() - INTERVAL '30 minutes', true),
  ('30000000-0000-0000-0000-000000000001', 'user',    'ชอบคอนเทนต์มากเลยครับ! มีแพลนทำวิดีโอเรื่องทำงานในไต้หวันไหมครับ?', NOW() - INTERVAL '25 minutes', true),
  ('30000000-0000-0000-0000-000000000001', 'creator', 'มีค่ะ! กำลังทำอยู่เลยค่ะ รอชมนะคะ 😊',     NOW() - INTERVAL '15 minutes', false),
  ('30000000-0000-0000-0000-000000000001', 'creator', 'ขอบคุณที่ติดตามนะคะ 🙏',                     NOW() - INTERVAL '10 minutes', false),
  -- conv-2 (rizkipratama)
  ('30000000-0000-0000-0000-000000000002', 'user',    'Halo Rizki! Saya baru subscribe nih 😊',    NOW() - INTERVAL '3 hours',    true),
  ('30000000-0000-0000-0000-000000000002', 'creator', 'Halo! Selamat datang ya! Ada yang mau ditanyakan?', NOW() - INTERVAL '2 hours 30 minutes', true),
  ('30000000-0000-0000-0000-000000000002', 'user',    '打賞 NT$50 🎁',                               NOW() - INTERVAL '2 hours 12 minutes', true),
  ('30000000-0000-0000-0000-000000000002', 'creator', 'Makasih sudah subscribe ya!',                NOW() - INTERVAL '2 hours',    false),
  -- conv-3 (linchi)
  ('30000000-0000-0000-0000-000000000003', 'creator', 'Cảm ơn bạn đã ủng hộ! Nếu có câu hỏi gì cứ nhắn nhé 😊', NOW() - INTERVAL '1 day', true);

-- Backfill the tip amount on the 打賞 message only.
UPDATE messages SET tip_amount = 50
WHERE conversation_id = '30000000-0000-0000-0000-000000000002'
  AND body = '打賞 NT$50 🎁'
  AND tip_amount IS NULL;


-- ---------------------------------------------------------------------------
-- Notifications for the dev user
-- ---------------------------------------------------------------------------
INSERT INTO notifications (user_id, type, actor_name, body, link_to, is_read, created_at)
VALUES
  ('00000000-0000-0000-0000-000000000001', 'subscribe', 'Rizki Pratama', '訂閱了你的頻道',              '/creator/rizkipratama', false, NOW() - INTERVAL '5 minutes'),
  ('00000000-0000-0000-0000-000000000001', 'payment',   '系統通知',       '你的訂閱方案「基本方案」已成功啟用 ✅', NULL, false, NOW() - INTERVAL '30 minutes'),
  ('00000000-0000-0000-0000-000000000001', 'new_post',  'มายด์ ทิตา',     '發布了新貼文：台灣打工申請完整教學', '/creator/mindtita',     false, NOW() - INTERVAL '2 hours'),
  ('00000000-0000-0000-0000-000000000001', 'tip',       '匿名',           '給你打賞了 NT$50 🎁',          NULL, true,  NOW() - INTERVAL '1 day'),
  ('00000000-0000-0000-0000-000000000001', 'like',      'Nguyễn Linh',    '按讚了你的貼文',               NULL, true,  NOW() - INTERVAL '2 days');
