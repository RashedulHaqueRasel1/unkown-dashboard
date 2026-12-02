# Admin dashboard ও company portal: product ও UX plan

| | |
| --- | --- |
| Scope | Platform চালানোর পুরো ভেতরের দিক: admin dashboard আর company portal |
| Repo | **আলাদা repo**। Admin চলবে `adminzx.` subdomain-এ, company চলবে `company.` subdomain-এ, দুইটাই একই app। Repo-র নাম আর জায়গা client নিজে ঠিক করবেন। এই file আপাতত investor repo-র `docs/admin/`-এ রাখা হয়েছে; নতুন repo তৈরি হলে সেখানে সরে যাবে |
| কারা ব্যবহার করবে | **Admin** (পুরো platform) আর **company** (শুধু নিজের company)। একই app, login-এর পর role অনুযায়ী আলাদা দেখায় |
| Platform | Desktop first। Phone-এ মূল কাজগুলো (approve, pause, খোঁজা) চলবে |
| Investor app | Investor যা দেখে আর করে: [../investor-app-plan.md](../investor-app-plan.md)। এই file সেটার উল্টো দিক: যে data investor দেখে, সেটা কে, কীভাবে বসায় আর চালায় |
| Backend | Admin আর company API: [backend-docs/](backend-docs/README.md) (English, endpoint A1 থেকে A114, section 13)। Investor API-র shape [../backend-docs/](../backend-docs/README.md)-এ আছে, এই plan সেগুলোই ধরে নিয়েছে |
| ভাষা | এই plan বাংলায়। App-এর screen-এর লেখা (button, label, error) English-এ, investor app-এর মতো |

---

## Progress

শেষ update: ৩ ডিসেম্বর ২০২৬। Step 1 থেকে 8-এর frontend বানানো হয়েছে, mock API দিয়ে browser-এ যাচাই করা; Step 9-এর যাচাই হয়ে গেছে। আসল staff API-র সাথে মেলানো বাকি।

| Step | অবস্থা | কী করা যাবে | Backend file |
| --- | --- | --- | --- |
| 1. Repo, login আর shell | 🟨 Frontend done (2 Dec 2026); waiting for the staff API to check against | Admin আর company login, 2-step code, role অনুযায়ী menu, audit log-এর ভিত্তি | [01-auth-roles-audit.md](backend-docs/01-auth-roles-audit.md) |
| 2. Company আর আবেদন | 🟨 Frontend done (1 Dec 2026); waiting for the staff API to check against | আবেদন দেখা ও approve, company তৈরি, invite, team | [02-companies.md](backend-docs/02-companies.md) |
| 3. Product আর campaign | 🟨 Frontend done (1 Dec 2026); waiting for the staff API. Investor app-এ `paused` দেখানো, product Preview বাকি | Product বানানো, অনুমোদন, প্রকাশ, campaign on/off অনুমোদনসহ, kill switch | [03-products-campaigns.md](backend-docs/03-products-campaigns.md) |
| 4. Sales data, update, প্রশ্নোত্তর | 🟨 Frontend done (2 Dec 2026); waiting for the staff API. Investor app-এ edit করা উত্তরে "Edited" দেখানো বাকি | Sales আর unit value-র data বসানো (form ও CSV), correction, update লেখা, প্রশ্নের উত্তর | [04-sales-content.md](backend-docs/04-sales-content.md) |
| 5. Investor আর KYC | 🟨 Frontend done (2 Dec 2026); waiting for the staff API. Investor app-এর act-as (লাল bar, admin-এর code) বাকি। Investments tab Step 7-এ যোগ হয়েছে | Investor খোঁজা, profile, account আটকানো, KYC approve বা reject, investor-এর হয়ে investor app-এর সব কাজ ("Act as investor") | [05-investors-kyc.md](backend-docs/05-investors-kyc.md) |
| 6. Wallet চালানো | 🟨 Frontend done (2 Dec 2026); waiting for the staff API. Address-এর ২৪ ঘণ্টার অপেক্ষা তোলা (A96) বাকি: investor-এর address-এর তালিকার admin endpoint docs-এ নেই। Investor app-এর লেখা (withdraw-এর সময়, network fee) বাকি | Deposit দেখা ও মেলানো, withdrawal approve বা reject, coin/network on/off, balance ঠিক করা | [06-wallet-ops.md](backend-docs/06-wallet-ops.md) |
| 7. Investment, payout আর টাকার হিসাব | 🟨 Frontend done (3 Dec 2026); waiting for the staff API to check against | সব investment, আটকে থাকা "Calculating", হাতে payout, testing control, reserve fund, company-কে পাঠানো ও company থেকে পাওয়া টাকা, ledger | [07-investments-payouts.md](backend-docs/07-investments-payouts.md), [09-money-flow.md](backend-docs/09-money-flow.md) |
| 8. Setting, বার্তা, dashboard | 🟨 Frontend done (3 Dec 2026); waiting for the staff API. Admins screen (A10 থেকে A13) পরে যোগ হয়েছে (3 Dec 2026) | Fee, limit, investor-দের বার্তা, dashboard-এর সংখ্যা, audit log screen | [08-settings-dashboard.md](backend-docs/08-settings-dashboard.md) |
| 9. গতি, accessibility আর নিরাপত্তা যাচাই | 🟨 Frontend-এ যাচাই হয়েছে (3 Dec 2026), mock API দিয়ে। আসল API আর network-এ গতি আবার মাপতে হবে | সব screen-এর চূড়ান্ত যাচাই, permission-এর পরীক্ষা | — |

প্রতিটা step-এ admin আর company, দুই দিকের screen একসাথে বানানো হবে (যেখানে company-র কিছু করার আছে)। আলাদা "company portal step" নেই। কারণ section 1-এর নিয়ম ২: একই কাজ, একই screen।

### যা এখনো ঠিক হয়নি
- Section 14-এ এখন কোনো খোলা প্রশ্ন নেই।
- Live backend (onrender)-এ admin আর company-র সব API বানানো চলছে। এই plan backend docs-এর contract ধরে নিয়েছে; API তৈরি হলে মিলিয়ে দেখতে হবে।
- Step 3-এ backend docs-এ যা নেই, frontend যা ধরে নিয়েছে:
  - Draft-এ company-র প্রস্তাবিত target আর তারিখ ফেরত আসে `proposedCampaign` field-এ (না এলে খালি ধরা হয়)।
  - Admin একটা product পড়ে `GET /company/products/{id}` আর `Act-As-Company` header দিয়ে; `GET /admin/products/{id}` হলে সহজ হয়।
  - A34 আর A45 খালি array বা page, দুইভাবেই এলে পড়া যায়।
- Step 5-এ backend docs-এ যা নেই, frontend যা ধরে নিয়েছে:
  - A67-এর `kycStatus` আর `country` filter এখনো screen-এ নেই; শুধু account-এর অবস্থা, খোঁজা আর sort। Waiting KYC-র জন্য Identity checks queue আছে।
  - Freeze, unfreeze, close, 2-step reset আর KYC revoke-এ step-up চাওয়া হয় (docs-এ শুধু A80 আর A93-এ "Step-up: yes")। API না চাইলে code চাওয়াও হয় না।
  - Activity tab A14 পড়ে `entityType=investor&entityId=` দিয়ে।
  - A73 আর A74 খালি array বা page, দুইভাবেই এলে পড়া যায়; A75-এ `waitingHours` না এলে 0 ধরা হয়।
- Step 6-এ backend docs-এ যা নেই, frontend যা ধরে নিয়েছে:
  - A83 আর A87-এর `from` আর `to` পুরো UTC দিন হিসেবে যায়: `from` দিনের শুরু (`T00:00:00Z`), `to` দিনের শেষ (`T23:59:59Z`)। Investor-এর Wallet tab `investorId` আর `limit=10` দিয়ে পড়ে, সব অবস্থার।
  - A90-এর batch approve-এ শুধু সতর্কতা ছাড়া (কোনো `flags` নেই) withdrawal বাছাই করা যায়; API শুধু `alert` আটকায়, plan সব সতর্কতাকেই আলাদা দেখতে বলে।
  - Withdrawal approve-এ (একটা বা একসাথে কয়েকটা) পরিমাণ আবার টাইপ করতে হয় (section 10, স্তর ৩)। এটা শুধু screen-এ যাচাই হয়, API-তে যায় না।
  - A91 (reject) আর A92 (hold) কোনো code চায় না; reject-এ `Idempotency-Key` যায়। A95-এ সবসময় step-up token থাকলে পাঠানো হয়, API শুধু বন্ধ করার সময় চায়।
  - A95-এ বদলানো যায়: deposit আর withdrawal খোলা কিনা, সবচেয়ে কম deposit আর withdrawal, network fee, সাধারণত কত মিনিট। `confirmationsRequired` আর `sortOrder` শুধু দেখা যায়।
  - A94 খালি array বা page, দুইভাবেই এলে পড়া যায়, `sortOrder` ধরে সাজানো।
  - A96-এর জন্য investor-এর withdrawal address-এর তালিকা দরকার (যেমন `GET /admin/investors/{id}/addresses`), যা docs-এ নেই। তাই এটা এখনো বানানো হয়নি।
- Step 7-এ backend docs-এ যা নেই, frontend যা ধরে নিয়েছে:
  - A100-এর `dryRun` উত্তর সরাসরি calculation, অথবা `{ calculation }` আকারে। Preview-তে প্রতিটা সংখ্যা থাকতে হয়। Low risk-এ payout বিনিয়োগের চেয়ে কম হলে, বা payout ≠ বিনিয়োগ + লাভ − fee হলে confirm বন্ধ থাকে।
  - A101 (cancel) `Idempotency-Key` ছাড়া যায়; A102 (auto-renew) step-up ছাড়া যায়, API চাইলে code চাওয়া হয়।
  - Test control (A103 থেকে A107)-এর উত্তর পড়া হয় না, শুধু page refresh।
  - A121 আর A122-এর তারিখ বেছে নেওয়া দিনের UTC মধ্যরাত (`T00:00:00Z`) হিসেবে যায়। A122-এ কারণ ঐচ্ছিক।
  - A123 (reverse) `Idempotency-Key` ছাড়া যায়।
  - Investor-এর Investments tab A97 পড়ে `investorId` আর `limit=25` দিয়ে। Product, company আর investor filter address থেকে নেওয়া হয়, screen-এ বাছার জায়গা নেই।
  - A99 cursor দিয়ে page করা হয়।
  - অজানা investment status "Calculating" হিসেবে, অজানা stuck কারণ "error" হিসেবে পড়া হয়। A115-এ `checks` না এলে "এখনো যাচাই হয়নি" দেখায়।
  - Company funding-এর product তালিকা A39 থেকে `companyId` দিয়ে আসে।
  - A115-এর product-এ `companyId` নেই, তাই Treasury-র product সারি product ধরে filter করা Investments-এ নিয়ে যায়।
- Step 8-এ backend docs-এ যা নেই, frontend যা ধরে নিয়েছে:
  - Inbox item-এর `link`, `dataLate` আর `liveCampaigns`-এ `companyId` থাকলে product-এর page খোলে (`?company=`); না থাকলে তালিকার page খোলে (Products, Campaigns)।
  - Menu-র Inbox-এর সংখ্যা `GET /admin/inbox?limit=1` থেকে নেওয়া `counts.all`, প্রতি ৩০ সেকেন্ডে, tab দেখা গেলে। "Mark as seen"-এর পর সাথে সাথে আবার পড়া হয়।
  - Inbox-এ অজানা `type`-এর item বাদ পড়ে; অজানা `level` "normal" ধরা হয়। Inbox side panel না খুলে আগের screen-গুলো খোলে (KYC আর withdrawal পরেরটায় চলে যায়)।
  - Audit log-এর "What" filter `action=<area>.` হিসেবে যায় (action-এর শুরু মেলানো)। Area, entity type আর actor kind-এর তালিকা docs থেকে আন্দাজ করা।
  - A15 (company-র Activity) A14-এর মতো একই query নেয় বলে ধরা হয়েছে।
  - CSV export (rule S14) app-এর `/audit-log/export` আর `/activity/export` route দিয়ে যায়, যাতে cookie আর filter সাথে যায়; `format=csv`, cursor আর limit ছাড়া।
  - A111 (বার্তা পাঠানো)-তে `Idempotency-Key` যায়; product-এর link A39-এর `slug` দিয়ে যায়। আগে `dryRun` দিয়ে কতজন পাবে দেখানো হয়।
  - A108-এ নতুন fee শুরু হয় এখনই, অথবা পরের কোনো দিনের ০০:০০ UTC-তে।
  - A109-এর সীমা (সবচেয়ে কম আর বেশি) শুধু screen-এ যাচাই হয়।
- Admins screen (A10 থেকে A13), Step 8-এর পরে যোগ হয়েছে; backend docs-এ যা নেই, frontend যা ধরে নিয়েছে:
  - `/admins`: status-এর tab (All, Active, Invited, Suspended), cursor দিয়ে page। A10 শুধু `status` নেয়, তাই search বা sort নেই।
  - A11-এর উত্তর ("the invite") `{ email, name, expiresAt }` আকারে পড়া হয়, A7-এর invite-এর মতো; বাড়তি field থাকলেও চলে।
  - নিজের সারিতে কোনো button নেই: নিজেকে suspend করা API আটকায় (`cannot_suspend_self`), আর নিজের 2-step reset করলে কাজের মাঝে নিজেই বেরিয়ে যেতে হয়। অন্য admin সেটা করে।
  - Invited সারিতে suspend বা reset নেই (A12 শুধু `active` আর `suspended` নেয়); invite বাতিলের endpoint docs-এ নেই।
  - A13 company-র লোকের জন্যও: admin-এর company page-এর Team-এ active সদস্যের পাশে "Reset two-step sign-in" (`admin.manage` থাকলে)। একই endpoint `/admin/admins/{id}/reset-2fa`, company user-এর id দিয়ে।
  - তিনটাতেই কারণ আর নতুন code লাগে (step-up); `last_admin` আর `cannot_suspend_self`-এ API-র বার্তাই dialog-এ দেখায়।
- Step 9-এর যাচাই (৩ ডিসেম্বর ২০২৬):
  - **Permission:** company portal-এ admin-এর ২৫টা route (তালিকা, detail আর CSV export) proxy থেকেই আসল 404 দেয়, session ছাড়াও। Admin portal-এ company-র নিজের section (Team, Profile, Updates, Questions, Requests, Funding, Activity) act-as ছাড়া আসল 404। প্রতিটা page নিজেও `SignedIn` দিয়ে যাচাই করে।
  - **গতি:** production build-এ প্রতিটা route-এর JavaScript (gzip, framework সহ, সর্বোচ্চ হিসাব) ২০০ kB-এর কম; সবচেয়ে বড় product page (sales chart সহ) ১৮৯ kB। Mock API দিয়ে প্রথম screen ০.২ সেকেন্ডের মধ্যে load হয়; আসল API-র সময় যোগ হবে।
  - **Keyboard (section 7, নিয়ম ৫):** `/` search-এ যায়, `j`/`k` দিয়ে Inbox আর table-এর সারিতে উপর-নিচ, `a`/`r` screen-এর একমাত্র Approve বা Reject চাপে (confirm dialog তবু খোলে)। লেখার ঘরে বা dialog খোলা থাকলে কাজ করে না। Application, KYC আর withdrawal-এর page-এ `a`/`r` আছে।
  - **Accessibility:** প্রতিটা dialog-এর title-এর আলাদা id (একই page-এ কয়েকটা dialog থাকলেও screen reader ঠিক নাম পড়ে)। "Skip to content" `main`-এ focus নেয়। ৩৬০ px-এ কোনো page পাশে scroll হয় না (product page-এর tab ঠিক করা হয়েছে)।
  - **নিরাপত্তা:** প্রতিটা উত্তরে `Content-Security-Policy: frame-ancestors 'none'`, `X-Frame-Options: DENY`, `nosniff`, `Referrer-Policy: same-origin`, `X-Robots-Tag: noindex`; production-এ HSTS; `X-Powered-By` নেই; `robots.txt` সব বন্ধ রাখে।
  - **বাকি:** পুরো CSP (script-এর nonce সহ) এখনো নেই, শুধু frame আর form-এর নিয়ম। Company member (owner না) role mock-এ নেই, তাই শুধু test দিয়ে যাচাই।
- Step 4-এ backend docs-এ যা নেই, frontend যা ধরে নিয়েছে:
  - A61 আর A62-এর `dryRun` উত্তর `{ preview, candles }` আকারে, অথবা শুধু settlement preview (তখন candle খালি ধরা হয়)।
  - A55-এ admin-এর সরাসরি correction-এর উত্তরে বদলানো sales row আসে (না এলে শুধু page refresh হয়)। A62-এর আসল উত্তর পড়া হয় না, শুধু refresh।
  - A60-এর candle-এ `source` আর `usedInPayouts` না এলে `formula` আর `false` ধরা হয়।
  - A66-এ উত্তর লুকাতে question-এর id দেওয়া হয় (`/admin/content/answer/{questionId}/hide`), কারণ উত্তরের আলাদা id docs-এ নেই।
  - A64-এ `productName`, উত্তরের `by` আর `hidden` না এলেও চলে; product-এর নাম company-র product list থেকে ভরা হয়।

---

## ১. মূল নিয়ম

প্রতিটা design সিদ্ধান্ত এই ছয়টা নিয়ম মেনে হবে। দুইটা উপায় সমান ভালো মনে হলে, যেটা এই নিয়ম বেশি মানে সেটা বেছে নিতে হবে।

1. **Admin সব করতে পারে।** Platform-এর এমন কোনো data বা কাজ থাকবে না যা admin দেখতে বা বদলাতে পারে না। কোনো কিছুর জন্য database-এ হাত দিতে হবে না।
2. **Company বা investor যা করে, admin-ও তা পারে।** Company-র প্রতিটা কাজ একবারই বানানো হবে। Company শুধু নিজের company-র জন্য করতে পারে; admin যেকোনো company-র হয়ে করতে পারে। Screen একই, শুধু কে কী দেখে তা আলাদা। Investor-এর ক্ষেত্রেও তাই: investor app-এ investor যা যা করতে পারে (invest, cancel, deposit, withdraw, address, KYC, setting), admin সেই investor-এর হয়ে সব করতে পারে (F15a), আর balance-ও সরাসরি বদলাতে পারে (F15)।
3. **Investor-এর জন্য নতুন কিছু খুলতে admin-এর অনুমোদন লাগে।** Company নতুন product প্রকাশ, campaign আবার চালু, target বা limit বদলাতে চাইলে সেটা একটা "অনুরোধ" হয়ে admin-এর কাছে যায়। কিন্তু **বন্ধ করা (pause) company সাথে সাথে করতে পারে**, কারণ বিপদের সময় অপেক্ষা করা যায় না। Update আর প্রশ্নের উত্তরও সরাসরি প্রকাশ হয়। Admin নিজে যা করে, সব সরাসরি হয়।
4. **প্রতিটা পরিবর্তনের রেকর্ড থাকে।** কে (কোন admin বা company user), কখন, কোন company-র হয়ে, আগে কী ছিল, পরে কী হলো, কেন। Audit log থেকে কিছু মোছা যায় না, admin-ও পারে না।
5. **টাকা হঠাৎ নড়ে না।** টাকা-সংক্রান্ত প্রতিটা কাজে confirm আর কারণ লেখা লাগে। টাকার কোনো রেকর্ড মোছা হয় না, শুধু উল্টো একটা entry দিয়ে ঠিক করা হয় (reversal বা correction)।
6. **Investor-এর চলমান টাকা কখনো আটকায় না।** Campaign pause, company বন্ধ, kill switch, যাই হোক না কেন: চলমান investment মেয়াদ শেষে স্বাভাবিকভাবে payout হবে, আর wallet-এর টাকা তোলা যাবে।

---

## ২. কারা ব্যবহার করবে

| Role | কে | কী চায় | কী নিয়ে চিন্তা | Design কী করে |
| --- | --- | --- | --- | --- |
| **Admin** | Platform-এর লোক | সব কাজ এক জায়গা থেকে, দ্রুত | ভুল click-এ টাকা নড়া, কোন কাজ বাকি তা চোখ এড়িয়ে যাওয়া | "অপেক্ষায় আছে" inbox, টাকার কাজে confirm আর কারণ, audit log |
| **Company owner** | Company-র মালিক বা প্রধান | নিজের product চালানো, টাকা তোলা, investor-দের আস্থা | কাজ অনুমোদনে আটকে থাকা, ভুল data বসে যাওয়া | অনুরোধের অবস্থা স্পষ্ট দেখা যায়, data পাঠানোর আগে preview |
| **Company member** | Company-র কর্মী | Data বসানো, update লেখা, প্রশ্নের উত্তর | কোন কাজ তার অধিকারে আছে | যে কাজের অধিকার নেই, সেটা দেখায়ই না |

এখন admin এক ধরনেরই: সবার সব অধিকার। পরে লোক বাড়লে role ভাগ করা যাবে (যেমন KYC reviewer, finance, support)। তাই permission শুরু থেকেই "কাজ" ধরে লেখা হবে (যেমন `kyc.review`, `withdrawal.approve`), "admin কিনা" ধরে না। পরে role যোগ করলে শুধু কোন role কোন কাজ পারে তা ঠিক করতে হবে, code বদলাতে হবে না।

### কে কী করতে পারে

| কাজ | Company member | Company owner | Admin |
| --- | --- | --- | --- |
| Company profile, logo, তথ্য edit | ❌ | ✅ (verified badge বাদে) | ✅ সব |
| Team-এ লোক যোগ করা, সরানো | ❌ | ✅ | ✅ |
| Product তৈরি, draft edit | ✅ | ✅ | ✅ |
| Product অনুমোদনে পাঠানো | ❌ | ✅ | — |
| Product প্রকাশ (investor দেখবে) | ❌ | ❌ অনুরোধ যায় | ✅ সরাসরি |
| Campaign pause | ❌ | ✅ সাথে সাথে হয়, অনুমোদন লাগে না | ✅ সরাসরি |
| Campaign আবার চালু (resume) | ❌ | ✅ অনুরোধ, admin-এর অনুমোদন লাগে | ✅ সরাসরি |
| Campaign-এর target, limit, তারিখ বদলানো | ❌ | ✅ অনুরোধ | ✅ সরাসরি |
| Campaign একেবারে বন্ধ করা (`closed`) | ❌ | ✅ অনুরোধ | ✅ সরাসরি, দুইবার নিশ্চিত করে |
| সব campaign একসাথে বন্ধ (kill switch) | ❌ | ❌ | ✅ |
| Sales data বসানো | ✅ | ✅ | ✅ |
| Unit value-র candle হাতে বদলানো | ❌ | ❌ | ✅ (F8) |
| Unit value-র সূত্র ঠিক করা | ❌ শুধু দেখে | ❌ শুধু দেখে | ✅ (F8b) |
| Payout হয়ে যাওয়া সময়ের data ঠিক করা | ❌ | ✅ correction-এর অনুরোধ | ✅ correction |
| Product update লেখা | ✅ | ✅ | ✅ |
| Investor-এর প্রশ্নের উত্তর | ✅ | ✅ | ✅ |
| প্রশ্ন বা update লুকানো | ❌ | ❌ | ✅ |
| নিজের product-এর investor আর টাকার হিসাব দেখা | ✅ (নাম ছাড়া) | ✅ (নাম ছাড়া) | ✅ সব |
| Company-র আবেদন approve | — | — | ✅ |
| Investor, KYC, wallet, payout, setting | ❌ | ❌ | ✅ |
| Reserve fund, company-কে টাকা পাঠানো ও পাওয়ার হিসাব লেখা | ❌ | ❌ | ✅ (F19) |
| নিজের company কত পেয়েছে, কত দিতে হবে দেখা | ❌ | ✅ | ✅ |
| Investor-এর balance বদলানো | ❌ | ❌ | ✅ (F15) |
| Investor-এর হয়ে investor app-এর যেকোনো কাজ | ❌ | ❌ | ✅ (F15a) |
| Audit log দেখা | ❌ | ✅ শুধু নিজের company-র | ✅ সব |

Company কখনো investor-এর পুরো নাম, phone, email বা wallet দেখে না। দেখে শুধু মোট সংখ্যা: কতজন investor, কত টাকা, কোন plan-এ।

---

## ৩. পুরো যাত্রা এক নজরে

### একটা company-র যাত্রা

```mermaid
flowchart LR
    A["আবেদন<br/>public site /companies/apply"] --> B[Admin যাচাই করে]
    B -->|Approve| C["Company তৈরি<br/>owner-কে invite email"]
    B -->|আরও তথ্য চাই| A2[Company-কে email] --> B
    B -->|Reject| X[কারণসহ email]
    C --> D[Owner প্রথমবার login<br/>password আর 2-step]
    D --> E[Profile পূরণ, team যোগ]
    E --> F[Product তৈরি]
    F --> G[Admin অনুমোদন]
    G --> H[Campaign live]
    H --> I["Sales data নিয়মিত<br/>update, প্রশ্নোত্তর"]
    I --> J[Payout হয় investor-দের]
    J --> K[Campaign শেষ<br/>track record-এ যায়]
    K -.->|নতুন round| F
```

### একটা product আর তার campaign-এর অবস্থা

Investor app এখন campaign-এর ৫টা status চেনে: `scheduled`, `live`, `fully_funded`, `closed`, `completed` ([01-shared-objects.md](../backend-docs/01-shared-objects.md))। এই plan একটা নতুন status যোগ করে: **`paused`**। এছাড়া প্রকাশের আগের অবস্থাগুলো (`draft`, `in_review`, `changes_requested`) শুধু admin আর company দেখে, investor কখনো দেখে না।

```mermaid
stateDiagram-v2
    [*] --> draft: Company বা admin তৈরি করে
    draft --> in_review: Owner অনুমোদনে পাঠায়
    in_review --> changes_requested: Admin বদল চায়
    changes_requested --> in_review: আবার পাঠায়
    in_review --> scheduled: Admin অনুমোদন দেয়
    draft --> scheduled: Admin নিজে প্রকাশ করে
    scheduled --> live: শুরুর সময় আসে
    live --> paused: Pause, অনুমোদনসহ
    paused --> live: আবার চালু, অনুমোদনসহ
    live --> fully_funded: Target পূরণ
    fully_funded --> live: Cancel বা target বাড়ানোয় জায়গা খালি হয়
    live --> closed: শেষ তারিখ বা হাতে বন্ধ
    paused --> closed: হাতে বন্ধ
    fully_funded --> closed: শেষ তারিখ
    closed --> completed: সব investment-এর payout শেষ
    completed --> [*]
```

| Status | Investor কী দেখে | নতুন invest | চলমান investment | Auto-renew |
| --- | --- | --- | --- | --- |
| `draft`, `in_review`, `changes_requested` | কিছুই না | — | — | — |
| `scheduled` | "Opens on 5 Dec" | ❌ | — | — |
| `live` | স্বাভাবিক | ✅ | চলে | ✅ |
| `paused` (নতুন) | "Paused. Current investments keep running." | ❌ | চলে, স্বাভাবিক payout | ❌, টাকা wallet-এ ফেরে |
| `fully_funded` | "Fully funded" | ❌ | চলে | জায়গা থাকলে ✅ |
| `closed` | "Closed to new investments" | ❌ | চলে | ❌ |
| `completed` | Result সহ, track record-এ | ❌ | — | — |

---

## ৪. গঠন (Information architecture)

### Subdomain আর login

- একটাই app, দুইটা subdomain:
  - **`adminzx.<domain>`**: admin এখানে login করে।
  - **`company.<domain>`**: company-র owner আর member এখানে login করে।
- দুইটা subdomain একই app-এ যায়। App ঠিকানা দেখে login page সাজায়, আর login-এর পর role যাচাই করে: admin-এর account দিয়ে `company.`-এ বা company-র account দিয়ে `adminzx.`-এ ঢোকা যায় না ("This account can't sign in here.")। দুই subdomain-এর cookie আলাদা থাকে।
- Admin-এর ঠিকানা ইচ্ছা করে সহজে আন্দাজ করা যায় না (`adminzx.`), আর সেটা search engine-এ আসে না।
- Investor app-এর login এখানে কাজ করে না, আর এখানকার login investor app-এ কাজ করে না। Cookie আলাদা domain-এ থাকে।
- Admin নিজে নিজে register করতে পারে না। নতুন admin শুধু আরেকজন admin invite করে বানাতে পারে। Company user আসে শুধু invite দিয়ে।

### Menu

**Admin** (desktop-এ বাম পাশে, phone-এ উপরে menu button):

| Group | Menu |
| --- | --- |
| — | **Dashboard**, **Inbox** (অপেক্ষায় থাকা সব কাজ, সংখ্যাসহ) |
| Companies | Applications, Companies |
| Products | Products, Campaigns, Sales data |
| Investors | Investors, Identity checks |
| Money | Deposits, Withdrawals, Investments, Payouts, Treasury |
| Platform | Messages, Settings, Admins, Audit log |

**Company:**

| Menu |
| --- |
| Dashboard, Products, Sales data, Updates, Questions, Requests (আমার অনুরোধ), Funding (কত পেয়েছে, কত দিতে হবে), Company profile, Team, Activity (নিজের audit log) |

Admin যখন কোনো company-র হয়ে কাজ করে (flow F10), উপরে একটা রঙিন bar থাকে: **"Acting as Dhaka Tea Co · Stop"**। এই সময় সব কাজ company-র screen দিয়েই হয়, আর audit log-এ লেখা থাকে "admin Arif, Dhaka Tea Co-র হয়ে"।

### Screen map

```mermaid
flowchart TD
    Login[/login/] --> Dash[/Dashboard/]
    Dash --> Inbox[/inbox/]
    Inbox --> App[/applications/id/]
    Inbox --> PR[/products/id review/]
    Inbox --> CR[/requests/id campaign change/]
    Inbox --> KYC[/identity-checks/id/]
    Inbox --> WD[/withdrawals/id/]
    Inbox --> PO[/payouts stuck/]
    Dash --> Cos[/companies/] --> Co[/companies/id/]
    Co --> Team[/team/]
    Co --> Prods[/products/] --> Prod[/products/id/]
    Prod --> Camp[/campaign tab/]
    Prod --> Sales[/sales data tab/]
    Prod --> Upd[/updates and questions tab/]
    Dash --> Inv[/investors/] --> InvD[/investors/id/]
    InvD --> InvK[/KYC tab/]
    InvD --> InvW[/wallet tab/]
    InvD --> InvI[/investments tab/]
    Dash --> Money[/deposits, withdrawals,<br/>investments, payouts/]
    Dash --> Set[/settings/]
    Dash --> Audit[/audit-log/]
```

### নতুন repo-র গঠন (প্রস্তাব)

Investor repo-র মতোই stack আর নিয়ম, যাতে একজন developer দুই repo-তেই সহজে কাজ করতে পারে:

- Next.js 16, React 19, Tailwind 4, Jest। `docs/structure.md`-এর একই নিয়ম: component-এ state নেই, সব state hook-এ; API call hook থেকে server action দিয়ে; প্রতিটা response decoder দিয়ে যাচাই; `/app`-এ কোনো sample data নেই; `actions`, `hooks`, `lib`-এ ৯০% test coverage।
- Font, রং আর `DESIGN.md`-এর token investor app থেকে নেওয়া হবে, তবে admin-এর জন্য কিছুটা ঘন layout (section 7)।

```
src/app/
  layout.tsx                     html, body, fonts
  (auth)/login/                  admin আর company একই login
  (auth)/invite/[token]/         invite থেকে প্রথম password
  (console)/                     login-এর পরের সব screen
    layout.tsx                   ConsoleShell: role অনুযায়ী menu, "Acting as" bar
    page.tsx                     Dashboard
    inbox/
    applications/  applications/[id]/
    companies/  companies/[id]/  companies/[id]/team/
    products/  products/new/  products/[id]/          tabs: details, campaign, sales, updates, questions
    requests/  requests/[id]/
    investors/  investors/[id]/                        tabs: profile, KYC, wallet, investments, devices
    identity-checks/  identity-checks/[id]/
    deposits/  withdrawals/  withdrawals/[id]/
    investments/  investments/[id]/  payouts/
    messages/  settings/  admins/  audit-log/
src/proxy.ts                     login ছাড়া /login-এ পাঠায়; role ভুল হলে 404
```

Company যে route-এ যাওয়ার অধিকার রাখে না (যেমন `/investors`), সেখানে গেলে **404** দেখে, 403 না। তাতে বোঝা যায় না যে এমন page আছে।

---

## ৫. User flows

প্রতিটা flow-এ লেখা আছে: কার জন্য, কোথা থেকে শুরু, ধাপগুলো, আর কিছু ভুল হলে কী দেখায়। Screen-এর নাম section 6-এর সাথে মেলে।

### F1. Admin আর company-র login

**কার জন্য:** সবাই · **শুরু:** login page

```mermaid
flowchart TD
    A[Email আর password] --> B{ঠিক?}
    B -->|না| B1["Email or password is wrong.<br/>৫ বার ভুলে ১৫ মিনিট বন্ধ"]
    B1 --> A
    B -->|হ্যাঁ| C["2-step code<br/>authenticator app"]
    C -->|ঠিক| D{Role}
    D -->|Admin| E[Admin dashboard]
    D -->|Company| F[Company dashboard]
    C -->|ভুল| C
```

- **2-step code সবার জন্য বাধ্যতামূলক**, বন্ধ করা যায় না। Investor app-এ code আসে SMS-এ; এখানে authenticator app (TOTP) ভালো, কারণ SIM বদলে কেউ admin-এ ঢুকতে পারবে না। এর জন্য QR code library লাগবে।
- Session: কিছু না করলে ৩০ মিনিটে logout। সর্বোচ্চ ১২ ঘণ্টা, তারপর আবার login।
- টাকার কাজ (withdrawal approve, balance বদলানো, payout চালানো, kill switch) করার আগে আবার 2-step code চায়, login থাকা অবস্থাতেও।
- নতুন device বা নতুন দেশ থেকে login হলে সব admin-কে email যায়।
- Password ভুলে গেলে: email-এ link, তারপর 2-step code। Code-এর device হারালে আরেকজন admin reset করে দেয়।

| ভুল বা বিশেষ অবস্থা | কী দেখায় |
| --- | --- |
| Account আটকানো | "This account is suspended. Contact an admin." |
| Company-টাই suspended | Owner আর member login করতে পারে, শুধু পড়তে পারে, কিছু বদলাতে পারে না। উপরে লেখা: "Dhaka Tea Co is suspended. You can view, not change." |
| Invite link-এর মেয়াদ শেষ (৭ দিন) | "This invite has expired. Ask for a new one." |

### F2. Company-র আবেদন যাচাই

**কার জন্য:** admin · **শুরু:** Inbox বা Applications

Public site-এর form (`/companies/apply`, endpoint 15 `POST /companies/applications`) এখন এগুলো পাঠায়: company-র নিবন্ধিত নাম, দেশ, registration number, website, sector, বার্ষিক আয়, কত টাকা তুলতে চায়, আর যোগাযোগের মানুষের নাম, পদ, email ও phone।

```mermaid
flowchart TD
    A[নতুন আবেদন<br/>Inbox-এ আসে] --> B[Admin খোলে]
    B --> C["যাচাই: registration number,<br/>website, যোগাযোগ, একই company<br/>আগে আবেদন করেছে কিনা"]
    C --> D{সিদ্ধান্ত}
    D -->|Approve| E["Company তৈরি হয়<br/>আবেদনের তথ্য দিয়ে পূরণ"]
    E --> F[F3: owner-কে invite]
    D -->|আরও তথ্য চাই| G["Admin লেখে কী লাগবে<br/>email যায়, অবস্থা: Waiting for company"]
    D -->|Reject| H["কারণ লেখা বাধ্যতামূলক<br/>email যায়"]
```

| বিশেষ অবস্থা | কী হয় |
| --- | --- |
| একই registration number দিয়ে আগে company আছে | উপরে সতর্কতা: "A company with this registration number already exists: Dhaka Tea Co." সাথে link |
| একই email থেকে অনেক আবেদন | তালিকায় একসাথে দেখায়, একটায় সিদ্ধান্ত নিলে বাকিগুলো "Duplicate" করে বন্ধ করা যায় |
| আবেদন ৩ দিনের বেশি পড়ে আছে | Inbox-এ "3 days waiting" লাল রঙে |
| Reject হওয়া company আবার আবেদন করে | আগের আবেদন আর কারণ পাশে দেখায় |

### F3. Company-কে invite আর প্রথম login

**কার জন্য:** admin, company owner · **শুরু:** আবেদন approve, বা admin নিজে company তৈরি করলে

1. Admin owner-এর email দেয় (আবেদনের যোগাযোগের email আগে থেকে বসানো থাকে)।
2. Owner email পায়: "You're invited to manage Dhaka Tea Co on Vestora." Link ৭ দিন কাজ করে।
3. Owner link খোলে → নাম দেখে নিশ্চিত করে → password দেয় → authenticator app যোগ করে → company dashboard।
4. Dashboard-এ প্রথমবার একটা checklist থাকে: "Add your logo · Write about your company · Add a team member · Create your first product"।

Admin আবেদন ছাড়াও সরাসরি company তৈরি করতে পারে (যেমন testing-এর জন্য, বা যে company phone-এ কথা বলে এসেছে)। তখনও audit log-এ কারণ লেখা থাকে।

### F4. Company team

**কার জন্য:** company owner, admin · **শুরু:** Team

- Owner email দিয়ে member invite করে, role বেছে নেয়: **Owner** বা **Member**।
- একটা company-তে অন্তত একজন owner থাকতেই হবে। শেষ owner নিজেকে সরাতে পারে না।
- কাউকে সরালে তার সব session সাথে সাথে বন্ধ হয়।
- Owner হারিয়ে গেলে বা চাকরি ছেড়ে দিলে admin নতুন owner বসায়।
- একজন মানুষ শুধু একটা company-র team-এ থাকতে পারে: এক email, এক company। অন্য company-র team-এ ইতিমধ্যে থাকা email invite করলে: "This email already belongs to another company's team."

### F5. Product তৈরি, অনুমোদন আর প্রকাশ

**কার জন্য:** company, admin · **শুরু:** Products → New product

Product-এ যা যা থাকে, investor app-এ যেভাবে দেখায় ([04-browse.md](../backend-docs/04-browse.md)):

| অংশ | Field |
| --- | --- |
| মূল তথ্য | নাম, ছবি, category, বিবরণ, দেশ |
| Plan | High risk (২৪ ঘণ্টা), Low risk (৭ বা ১৫ দিন), বা দুইটাই |
| Investor-এর ভাগ | `investorSharePercent`: product-এর net profit-এর কত % investor পায় |
| Limit | সবচেয়ে কম আর সবচেয়ে বেশি invest (প্রতি investor) |
| Campaign | Target (`targetCapCents`), শুরু আর শেষের সময় |
| Estimate | প্রথম ৩০ দিন data না থাকলে company-র forecast (`company_forecast`), পরে ৯০ দিনের ইতিহাস থেকে |
| ঝুঁকি | ঝুঁকির তালিকা, company নিজে লেখে। খালি রাখা যায় না |
| Documents | PDF (হিসাব, লাইসেন্স), প্রতিটা ১০ MB পর্যন্ত |
| Metrics | বিক্রির একক দাম, margin, বাজারে stock |

```mermaid
flowchart TD
    A[New product] --> B["Form পূরণ<br/>প্রতিটা অংশ আলাদা save"]
    B --> C["Preview: investor app-এ<br/>যেমন দেখাবে"]
    C --> D{কে?}
    D -->|Company owner| E[Send for review]
    E --> F[Admin-এর Inbox]
    F --> G{Admin}
    G -->|Approve| H["scheduled<br/>শুরুর সময়ে live"]
    G -->|বদল চাই| I["changes_requested<br/>কোন field, কী বদলাতে হবে"]
    I --> B
    D -->|Admin| H
```

- Preview investor app-এর product page-এর মতো করে দেখায়, যাতে company বোঝে investor ঠিক কী দেখবে।
- Admin বদল চাইলে নির্দিষ্ট field-এর পাশে মন্তব্য লেখে। Company সেই মন্তব্য field-এর পাশেই দেখে।
- **প্রকাশের পর বদলানো:**
  - বিবরণ, ছবি, documents: company সরাসরি বদলায়, audit log-এ যায়।
  - ঝুঁকির তালিকা: সরাসরি যোগ করা যায়, কিন্তু **কোনো ঝুঁকি মুছতে admin-এর অনুমোদন লাগে**। এতে company নীরবে ঝুঁকি লুকাতে পারে না।
  - Plan, investor-এর ভাগ, limit, target, তারিখ: অনুরোধ হয়ে admin-এর কাছে যায় (F6)।
  - চলমান investment-এর শর্ত কখনো বদলায় না। নতুন শর্ত শুধু নতুন investment-এ খাটে।

| ভুল বা বিশেষ অবস্থা | কী দেখায় |
| --- | --- |
| প্রয়োজনীয় field খালি রেখে পাঠানো | Field-এর নিচে: "Add at least one risk." উপরে কয়টা বাকি তার তালিকা |
| শেষের সময় শুরুর আগে | "The end must be after the start." |
| Min invest Max-এর চেয়ে বেশি | "The smallest investment can't be more than the largest." |
| Company suspended | Send for review বন্ধ, কারণ লেখা |

### F6. Campaign on/off (অনুমোদনসহ)

**কার জন্য:** company owner, admin · **শুরু:** Product → Campaign tab

**সিদ্ধান্ত:**
- **Pause (off):** company সাথে সাথে করতে পারে, কোনো অনুমোদন লাগে না। যেমন রাতে factory-তে আগুন লাগলে company নিজেই তখনই বন্ধ করে দেবে।
- **Resume (on):** company অনুরোধ পাঠায়, admin approve করলে তবেই চালু হয়।
- Admin দুইটাই সরাসরি করতে পারে।

```mermaid
flowchart TD
    P["Pause campaign"] --> PR["কারণ লেখা বাধ্যতামূলক<br/>Confirm dialog"]
    PR --> PG["সাথে সাথে paused<br/>investor app-এ দেখায়"]
    PG --> PN["সব admin-কে সাথে সাথে email<br/>Inbox-এ: Paused by company, দেখুন"]

    R["Resume campaign"] --> RC{কে?}
    RC -->|Company| RD["অনুরোধ তৈরি, কারণসহ<br/>campaign-এ লেখা: Resume requested"]
    RD --> RE[Admin-এর Inbox]
    RE --> RF{Admin}
    RF -->|Approve| RG["live<br/>Watchlist-এ যারা আছে তাদের notification"]
    RF -->|Reject| RH[কারণসহ company-কে জানানো<br/>paused থাকে]
    RC -->|Admin| RI["Confirm dialog"] --> RG
```

Company pause করলে admin Inbox-এ সেটা "দেখার জন্য" আসে, অনুমোদনের জন্য না। Admin দেখে নেয় কারণটা ঠিক আছে কিনা। দরকার হলে company-র সাথে কথা বলে, নিজে resume করে দেয়।

**Pause হলে যা হয়:**

| বিষয় | কী হয় |
| --- | --- |
| নতুন invest | সাথে সাথে বন্ধ। কেউ review screen-এ থাকলে confirm করার সময় "This product is paused. Your money is still in your wallet." |
| চলমান investment | চলতে থাকে, মেয়াদ শেষে স্বাভাবিক payout |
| ১৫ মিনিটের মধ্যে cancel | এখনো করা যায় |
| Auto-renew | মেয়াদ শেষে renew হয় না। টাকা wallet-এ ফেরে, investor notification পায়: "Dhaka Tea Co paused this product, so your money is back in your wallet." |
| Explore আর Home | Product দেখা যায়, গায়ে লেখা "Paused"। Suggested তালিকায় আসে না |
| শেষ তারিখ | ঘড়ি থামে না। Pause অবস্থায় শেষ তারিখ পার হলে `closed` হয়ে যায় |

**আবার চালু (resume) হলে:** `live` হয়। Watchlist-এ যারা product রেখেছে, তারা notification পায়: "Premium tea blend is open again."

| বিশেষ অবস্থা | কী হয় |
| --- | --- |
| Resume-এর অনুরোধ খোলা থাকতে company আবার অনুরোধ পাঠায় | "You already asked to resume this. Cancel that request first." |
| Resume-এর অনুরোধ খোলা থাকতে company মত বদলায় | "Cancel request" চাপলে অনুরোধ বাতিল, campaign paused-ই থাকে |
| Resume-এর অনুরোধ ২৪ ঘণ্টার বেশি পড়ে আছে | Inbox-এ লাল, সব admin-কে আবার email |
| Resume-এর অনুরোধ থাকাকালীন শেষ তারিখ পার হয়ে `closed` হয়ে গেছে | অনুরোধ নিজে থেকে বন্ধ হয়ে যায়, company-কে জানানো হয় |
| শেষ তারিখ পার হওয়ার পর resume | হয় না। আগে শেষ তারিখ বাড়ানোর অনুরোধ লাগে |
| Company বারবার pause আর resume-এর অনুরোধ করে | Admin-এর Inbox-এ গত ৩০ দিনে কতবার pause হয়েছে তা দেখায় |

### F7. সব campaign একসাথে বন্ধ (kill switch)

**কার জন্য:** শুধু admin · **শুরু:** Settings → Emergency

টাকার platform-এ কোনো গোলমাল হলে (hack-এর সন্দেহ, payment provider বন্ধ, আইনি নোটিশ) সব নতুন invest একসাথে বন্ধ করার উপায়।

- একটা switch: **"Pause all new investments"**। এটা চালু করতে কারণ লিখতে হয়, 2-step code দিতে হয়, আর `PAUSE ALL` লিখে নিশ্চিত করতে হয়।
- আলাদা আরও দুইটা switch: **"Pause all deposits"** আর **"Pause all withdrawals"**। Investor app এগুলো আগে থেকেই চেনে (`depositsOpen`, `withdrawalsOpen`, endpoint 36)।
- Investor app-এর সব screen-এর উপরে একটা বার্তা দেখায় (admin লেখে, যেমন "New investments are paused for maintenance. Your money is safe.")।
- নিয়ম ৬ অনুযায়ী চলমান investment-এর payout চলতে থাকে।
- বন্ধ করার সময় সব admin email পায়। আবার চালু করতেও 2-step code লাগে।

### F8. Sales আর unit value-র data

**কার জন্য:** company, admin · **শুরু:** Product → Sales data tab, বা menu-র Sales data

Investor app যা দেখায়, তার সবই এই data থেকে আসে:
- Sales tab: দিন বা মাস অনুযায়ী বিক্রি, আয়, লাভ, investor-দের দেওয়া টাকা (endpoint 27)
- Unit value-র candle chart (endpoint 26)
- Product-এর metrics: ৩০ দিনের বিক্রি ও আয়, বাজারে stock, margin
- Payout: investor কত পাবে

```mermaid
flowchart TD
    A{কীভাবে?} -->|একটা দিন বা ঘণ্টা| B["Form: সময়, কত বিক্রি,<br/>আয়, লাভ, stock"]
    A -->|অনেক| C["CSV upload<br/>template download করা যায়"]
    C --> D["যাচাই: প্রতিটা সারি<br/>ভুল সারি লাল, কারণসহ"]
    D --> E["Preview: কী যোগ হবে,<br/>কী বদলাবে, chart কেমন হবে"]
    B --> E
    E --> F[Confirm]
    F --> G["Data বসে যায়<br/>investor app-এ দেখায়"]
    G --> H{ঐ সময়ের payout<br/>হয়ে গেছে?}
    H -->|না| I[স্বাভাবিক]
    H -->|হ্যাঁ| J["সরাসরি বদলানো যায় না<br/>F8a: correction"]
```

- Unit value কীভাবে sales থেকে হিসাব হয়, সেই সূত্র **admin ঠিক করে**, প্রতিটা product-এর জন্য আলাদা (F8b)। Company শুধু sales data দেয়; candle সেই সূত্রে নিজে থেকে তৈরি হয়।
- **Admin candle হাতে বদলাতে পারে** (সিদ্ধান্ত): Unit value chart-এ কোনো candle বেছে open, high, low, close বদলানো যায়, বা একটা সময়ের candle নতুন করে বসানো যায়। নিয়ম:
  - কারণ লেখা বাধ্যতামূলক, audit log-এ আগের আর পরের সংখ্যা থাকে।
  - যে candle দিয়ে কোনো investment শুরু বা শেষ হয়েছে (payout-এর হিসাবে ব্যবহার হয়েছে), সেটা বদলালে F8a-র মতো preview দেখায়: কতজন investor, কত টাকার পার্থক্য। তারপর admin ঠিক করে payout-ও ঠিক করবে কিনা।
  - হাতে বদলানো candle পরে sales data এলে নিজে থেকে মুছে যায় না। Admin "Recalculate from sales" চাপলে তবেই আবার হিসাব হয়।
  - Company candle বদলাতে পারে না, শুধু দেখে।
- **Data দেরিতে আসা:** নির্দিষ্ট সময়ে (যেমন প্রতি ঘণ্টায়) data না এলে investor app-এ লেখা দেখায় "Last updated 2h ago" (`live: false`)। Admin dashboard-এ "Data late" তালিকায় product-টা আসে, আর company-কে email যায়।
- **সন্দেহজনক সংখ্যা:** আগের ৩০ দিনের গড়ের চেয়ে ৩ গুণ বেশি বা কম হলে preview-তে হলুদ সতর্কতা দেখায়: "Revenue is 4× the 30-day average. Check before saving."। Save করা যায়, তবে audit log-এ চিহ্ন থাকে, আর admin না দেখা পর্যন্ত এই data দিয়ে payout হয় না (F8a)।
- CSV-তে একই সময়ের দুইটা সারি থাকলে ভুল ধরা হয়, কোনোটাই বসে না।

#### F8b. Unit value-র সূত্র (admin ঠিক করে)

**সিদ্ধান্ত:** sales data থেকে unit value কোন সূত্রে হিসাব হবে, সেটা admin ঠিক করে। Backend শুধু admin-এর বেছে নেওয়া সূত্রে হিসাব চালায়। Company সূত্র দেখতে পারে, বদলাতে পারে না।

**কোথায়:** Product → Sales data tab → "Unit value formula"। শুধু admin দেখে "Edit"।

**Admin যা বেছে নেয় (প্রস্তাব):**

| Setting | মানে | উদাহরণ |
| --- | --- | --- |
| শুরুর unit value | Campaign শুরুর সময় unit value কত | `100.00` |
| সূত্রের ধরন | নিচের তিনটার একটা | Profit-based |
| কোন সময় পর পর | কত সময়ের data দিয়ে একটা candle | প্রতি ঘণ্টা |

**সূত্রের ধরন (প্রস্তাব):**

| ধরন | হিসাব | কখন কাজে লাগে |
| --- | --- | --- |
| **Profit-based** (default) | নতুন unit value = আগের unit value × (1 + ঐ সময়ে investor-দের ভাগের লাভ ÷ pool)। Investor-দের ভাগ = লাভ × `investorSharePercent` | বেশিরভাগ product: লাভ হলে বাড়ে, ক্ষতি হলে কমে |
| **Revenue-based** | Profit-based-এর মতোই, শুধু লাভটা আন্দাজ করা হয় revenue × product-এর margin দিয়ে। Margin বসানো না থাকলে এটা বেছে নেওয়া যায় না | যে product-এর লাভের হিসাব দেরিতে আসে, কিন্তু বিক্রি সাথে সাথে জানা যায় |
| **Manual** | Admin প্রতিটা candle হাতে বসায়, sales data থেকে হিসাব হয় না | খুব নতুন product, বা বিশেষ অবস্থা |

**প্রতি সময়ে সর্বোচ্চ পরিবর্তনের সীমা:** admin বসায় (শুরুতে প্রতি ঘণ্টায় 2%, প্রতি দিনে 10%)। হিসাবে এর বেশি এলে সীমাটাই ধরা হয়, আর সেই সময়ের data-তে চিহ্ন পড়ে; admin না দেখা পর্যন্ত সেটা দিয়ে payout হয় না। এতে একটা ভুল সংখ্যায় সবাইকে বেশি টাকা দেওয়া হয় না। পুরো হিসাব backend docs-এ: [04-sales-content.md](backend-docs/04-sales-content.md#unit-value-formula)।

সূত্রগুলো প্রস্তাব। Admin নতুন ধরন চাইলে backend-এ যোগ করতে হবে। তাই backend docs-এ (section 13) সূত্রগুলো আলাদা করে লেখা থাকবে, যাতে পরে আরেকটা যোগ করা সহজ হয়।

```mermaid
flowchart TD
    A["Admin: Unit value formula → Edit"] --> B["ধরন আর setting বেছে নেয়"]
    B --> C["Preview: গত ৩০ দিনের data দিয়ে<br/>নতুন সূত্রে chart কেমন হতো,<br/>পুরোনো chart পাশাপাশি"]
    C --> D["কবে থেকে খাটবে বেছে নেয়<br/>এখন থেকে, বা ভবিষ্যতের সময়"]
    D --> E["কারণ + 2-step code → Save"]
    E --> F["নতুন candle নতুন সূত্রে<br/>পুরোনো candle আগের মতো"]
    F --> G{"পুরোনো candle-ও<br/>নতুন সূত্রে চাই?"}
    G -->|হ্যাঁ| H["Recalculate from sales<br/>F8a-র মতো preview আর নিয়ম"]
    G -->|না| I[শেষ]
```

**নিয়ম:**
- সূত্র বদলালে **শুধু সামনের candle** নতুন সূত্রে হয়। আগের candle বদলায় না, তাই chart হঠাৎ লাফ দেয় না।
- পুরোনো candle-ও নতুন সূত্রে চাইলে admin "Recalculate from sales" চাপে। যেসব candle দিয়ে payout হয়ে গেছে, সেগুলোর ক্ষেত্রে F8a-র নিয়ম খাটে: কম দেওয়া হলে investor পার্থক্য পায়, বেশি দেওয়া হলে শুধু Available থেকে যতটুকু আছে।
- চলমান investment-এর মাঝখানে সূত্র বদলালে তার payout শেষের unit value দিয়েই হয়, যেটা নতুন সূত্রে হিসাব হয়েছে। Preview-তে admin দেখে কতগুলো চলমান investment-এ প্রভাব পড়বে।
- Low risk-এর নিয়ম সূত্রের উপরে থাকে: সূত্রে যাই আসুক, investor তার দেওয়া টাকার কম পায় না।
- Investor app-এর estimate (`history_90d`) নতুন সূত্রে আবার হিসাব হয়।
- প্রতিটা বদল audit log-এ যায়: আগের সূত্র, নতুন সূত্র, কবে থেকে, কারণ।

#### F8a. Payout-এর data আর correction

**সিদ্ধান্ত:**
- Investor-কে কখনো বেশি টাকা দেওয়া হবে না।
- Investor-এর কোনো "বাকি" বা দেনা থাকবে না।
- Investor শুধু তার Available balance যতটুকু, ঠিক ততটুকুই withdraw করতে পারবে।

**তাই বেশি দেওয়া আটকানো হয় payout-এর আগেই:**
- Payout শুধু **পাকা (locked) data** দিয়ে হয়। একটা সময়ের sales data company যতক্ষণ খুশি বসাতে বা ঠিক করতে পারে, যতক্ষণ না সেই data দিয়ে কোনো payout হয়েছে।
- Payout-এর সময় সেই সময়ের data **lock** হয়ে যায়। Data না এলে investment `calculating`-এ অপেক্ষা করে (F14), আন্দাজে payout হয় না।
- "সন্দেহজনক সংখ্যা"-র সতর্কতা (উপরে) থাকা data দিয়ে payout নিজে থেকে হয় না। Admin দেখে "Use for payouts" চাপলে তবেই হয়। এতে ভুল সংখ্যা দিয়ে বেশি payout হওয়ার সম্ভাবনা কমে।

**Lock হওয়া data পরে ভুল প্রমাণ হলে (correction):**
1. Company বা admin **"Request a correction"** দেয়: কোন সময়, পুরোনো সংখ্যা, নতুন সংখ্যা, কারণ।
2. Admin preview দেখে: কতগুলো investment-এর হিসাব বদলাত, কতজনকে কম বা বেশি দেওয়া হয়েছে, মোট কত।
3. Chart আর sales-এর রেকর্ড ঠিক হয়।
4. **কম দেওয়া হয়ে থাকলে:** প্রতিটা investor-কে পার্থক্যটা দেওয়া হয় (`payout_adjustment`, যোগ)। History-তে "Payout correction" নামে দেখায়।
5. **বেশি দেওয়া হয়ে থাকলে:**
   - Investor-এর **Available-এ এই মুহূর্তে যা আছে, শুধু তার থেকেই** বাড়তিটা কাটা হয় (`payout_adjustment`, বিয়োগ)। History-তে "Payout correction" নামে দেখায়।
   - Available-এ কম থাকলে যতটুকু আছে ততটুকুই কাটা হয়, তার বেশি না। Balance শূন্যের নিচে নামে না। চলমান investment-এ হাত দেওয়া হয় না (নিয়ম ৬)।
   - **কোনো বাকি থাকে না**: পরের payout বা deposit থেকে কিছু কাটা হয় না। যতটুকু কাটা গেল না, সেটা admin-এর রেকর্ডে "Not recovered" হিসেবে থাকে, আর platform সেই ক্ষতি বহন করে।
6. Withdraw-এর নিয়ম বদলায় না: investor শুধু তার Available যতটুকু, ততটুকুই তুলতে পারে, আর প্রতিটা withdrawal admin approve করে (F13)।
7. সব কিছু audit log-এ যায়।

**উদাহরণ:** Amina-কে $20.00 বেশি দেওয়া হয়েছিল। ধরা পড়ার সময় তার Available-এ আছে $5.00, বাকি টাকা একটা চলমান investment-এ। এখন $5.00 কাটা হয়, Available হয় $0.00। বাকি $15.00 আর কখনো চাওয়া হয় না, admin-এর রেকর্ডে "Not recovered $15.00" থাকে। ঐ investment-এর payout এলে পুরো টাকাই Amina-র Available-এ যায়, আর সে সেটা withdraw করতে পারে।

### F9. Product update আর প্রশ্নোত্তর

**কার জন্য:** company, admin · **শুরু:** Product → Updates বা Questions tab, বা menu

- **Update:** শিরোনাম আর লেখা (শুধু plain text, line break থাকে, investor app-এ যেমন দেখায়)। Publish করলে সাথে সাথে investor app-এর Updates tab-এ আসে, আর যারা invest করেছে বা watchlist-এ রেখেছে তারা notification পায়।
- **প্রশ্ন:** উত্তর বাকি থাকা প্রশ্ন উপরে থাকে, কত দিন আগের তা দেখায়। উত্তর দিলে প্রশ্নকর্তা notification পায়।
- **উত্তরের পর edit:** করা যায়, investor app-এ "Edited" লেখা দেখায়, audit log-এ আগের লেখা থাকে।
- **Admin লুকাতে পারে:** অপমানজনক প্রশ্ন, ভুল তথ্যের update। লুকালে investor app-এ আর দেখায় না, কিন্তু মোছা হয় না। কারণ লিখতে হয়।
- **৪৮ ঘণ্টার বেশি উত্তর বাকি:** company dashboard-এ লাল, admin dashboard-এ "Unanswered questions" সংখ্যায়।

### F10. Admin যখন company-র হয়ে কাজ করে

**কার জন্য:** admin · **শুরু:** Company page → "Act as this company"

- Admin company-র screen-গুলো ঠিক যেভাবে company দেখে সেভাবে দেখে। উপরে রঙিন bar: **"Acting as Dhaka Tea Co · Stop"**।
- এই অবস্থায় admin যা করে, তা company-র কাজ হিসেবেই হয়। পার্থক্য দুইটা:
  - Company-র যেসব কাজে অনুমোদন লাগে (যেমন pause), admin-এর ক্ষেত্রে সেগুলো সরাসরি হয়।
  - Audit log-এ লেখা থাকে "admin Arif, Dhaka Tea Co-র হয়ে", আর company-র Activity page-এও সেটা দেখায়। Company বুঝতে পারে কোন কাজ তারা নিজে করেছে আর কোনটা admin করেছে।
- **Stop** চাপলে বা ৩০ মিনিট কিছু না করলে admin-এর নিজের view-তে ফেরে।

### F11. Investor-এর identity check (KYC)

**কার জন্য:** admin · **শুরু:** Inbox বা Identity checks

Investor যা পাঠায় ([03-identity-check.md](../backend-docs/03-identity-check.md)): পুরো নাম, জন্মতারিখ, জাতীয়তা, ঠিকানা, ID document (passport, national ID বা driving licence, সামনে আর পেছনে), selfie।

```mermaid
flowchart TD
    A["Queue: পুরোনোটা আগে<br/>অপেক্ষার সময় দেখায়"] --> B["পাশাপাশি: ID-র ছবি, selfie,<br/>লেখা তথ্য, বয়স হিসাব"]
    B --> C{সিদ্ধান্ত}
    C -->|Approve| D["kycStatus approved<br/>notification: You can invest now<br/>যে product থেকে এসেছিল সেখানে link"]
    C -->|Reject| E["কারণ বেছে নেওয়া বা লেখা<br/>কোন ধাপ আবার করতে হবে"]
    E --> F["kycStatus rejected<br/>investor শুধু সেই ধাপ আবার করে"]
    B --> G[Next: পরেরটা খোলে]
```

- **Reject-এর কারণের তালিকা আগে থেকে লেখা থাকে**, investor-এর জন্য লেখা, আর প্রতিটার সাথে কোন ধাপ আবার করতে হবে (`redoStep`):

  | কারণ (investor যা দেখে) | ধাপ |
  | --- | --- |
  | "The photo of your ID is blurry." | `document` |
  | "Part of your ID is cut off in the photo." | `document` |
  | "Your ID has expired." | `document` |
  | "Your selfie doesn't clearly show your face." | `selfie` |
  | "The name doesn't match your ID." | `personal` |
  | "The date of birth doesn't match your ID." | `personal` |
  | "We need a full address, including the postcode." | `address` |

  Admin নিজেও লিখতে পারে (সর্বোচ্চ ২০০ অক্ষর, [09-speed-accessibility.md](../backend-docs/09-speed-accessibility.md) section 6-এর নিয়মে)।
- **একই ID দুইজন:** একই document number বা খুব মিল থাকা selfie আগে অন্য account-এ থাকলে উপরে লাল সতর্কতা দেখায়।
- **১৮ বছরের কম:** নিজে থেকেই reject হয় (backend আগেই আটকায়)।
- **২৪ ঘণ্টার লক্ষ্য:** investor app ২৪ ঘণ্টা পর "Taking longer than usual" বলে। তাই queue-তে ২০ ঘণ্টার বেশি পুরোনো যেকোনোটা লাল।
- **Approve-এর পরে বাতিল:** admin পারে (যেমন পরে জাল ধরা পড়লে)। তখন investor-এর account আটকানো হয় (F15), টাকা আটকায় না, শুধু নতুন invest আর deposit বন্ধ।
- ছবিগুলো শুধু দেখা যায়, download করা যায় না। প্রতিবার খোলা audit log-এ যায়।

### F12. Deposit দেখা আর মেলানো

**কার জন্য:** admin · **শুরু:** Deposits

Deposit নিজে থেকে হয়: investor নিজের address-এ USDT বা USDC পাঠায়, payment provider-এর webhook backend-কে জানায়, balance বাড়ে ([05-wallet.md](../backend-docs/05-wallet.md))। Admin-এর কাজ হলো নজর রাখা আর যেগুলো আটকে যায় সেগুলো ঠিক করা।

- **তালিকা:** সময়, investor, coin, network, পরিমাণ, অবস্থা (`pending`, `completed`, `failed`, `reversed`), transaction hash, blockchain explorer-এর link।
- **Filter:** অবস্থা, coin, network, তারিখ, পরিমাণ।
- **আটকে থাকা:** ১ ঘণ্টার বেশি `pending` থাকলে আলাদা তালিকায় আসে।

| সমস্যা | Admin কী করে |
| --- | --- |
| Investor বলে টাকা পাঠিয়েছে, কিন্তু দেখা যাচ্ছে না | Transaction hash দিয়ে খোঁজে। Provider-এ পাওয়া গেলে "Match to investor" করে হাতে যোগ করে, কারণসহ |
| ভুল coin বা network-এ পাঠিয়েছে | **উদ্ধার করা হয় না** (সিদ্ধান্ত)। Admin শুধু রেকর্ডে "Wrong network, not recovered" লিখে রাখে। Investor app-এর deposit screen আগে থেকেই সতর্ক করে; লেখাটা পাকা করতে হবে (section 9) |
| সবচেয়ে কম deposit ($20)-এর চেয়ে কম পাঠিয়েছে | **Balance-এ যোগ হয় না, ফেরতও দেওয়া হয় না** (সিদ্ধান্ত)। Admin-এর তালিকায় "Below minimum, not credited" হিসেবে থাকে। Investor app-এর deposit screen-এ এটা আগে থেকেই স্পষ্ট লেখা থাকে (section 9) |
| Provider ভুল করে দুইবার জানিয়েছে | একই transaction hash দুইবার যোগ হয় না। দ্বিতীয়টা "Duplicate" হিসেবে দেখায় |
| ভুল করে যোগ হয়েছে | Reverse করা যায় (`reversed`), কারণ আর 2-step code লাগে। Investor-এর balance কমে যায় |

### F13. Withdrawal approve, আটকানো বা ফেরত

**কার জন্য:** admin · **শুরু:** Inbox বা Withdrawals

Investor app-এ withdrawal-এর ধাপ: পরিমাণ → review (fee সহ) → SMS code → "Withdrawal requested, Processing" → পাঠানো হলে "sent" notification, বাতিল হলে "rejected" notification আর টাকা wallet-এ ফেরে।

```mermaid
flowchart TD
    A[Investor withdraw করে] --> D["Admin-এর Inbox<br/>প্রতিটা withdrawal"]
    D --> E["Admin দেখে: investor-এর ইতিহাস,<br/>deposit আর invest, address,<br/>আগের withdrawal"]
    E --> F{সিদ্ধান্ত}
    F -->|Approve + 2-step code| C[পাঠানো হয়]
    F -->|Reject| G["কারণ লেখা<br/>টাকা wallet-এ ফেরে<br/>withdrawal_rejected notification"]
    F -->|Hold| H["Investor-কে জিজ্ঞেস করা<br/>অবস্থা Processing থাকে"]
    C --> I{Blockchain}
    I -->|সফল| J[withdrawal_sent]
    I -->|ব্যর্থ| G
```

- **প্রতিটা withdrawal-এ admin-এর অনুমোদন লাগে** (সিদ্ধান্ত), পরিমাণ যাই হোক। নিজে থেকে কিছু পাঠানো হয় না।
- Review-এ এই সতর্কতাগুলো হলুদ বা লাল করে উপরে দেখায়, যাতে admin দ্রুত বোঝে কোনটা ভালো করে দেখতে হবে:
  - বড় পরিমাণ, বা ২৪ ঘণ্টায় মোট অনেক
  - Account তৈরির ৭ দিনের মধ্যে প্রথম withdrawal
  - Deposit করে invest না করেই তুলে নেওয়া (টাকা ধোলাইয়ের সাধারণ লক্ষণ)
  - Address-টা support যোগ করেছে, investor নিজে না (F15a)
- সতর্কতা নেই এমনগুলো একসাথে বেছে **"Approve selected"** করা যায়, একবার 2-step code দিয়ে।
- **Reject-এর কারণ** investor দেখে, তাই investor-এর ভাষায় লিখতে হয়: "We couldn't confirm this address belongs to you. Contact us to withdraw."।
- **সময়:** প্রতিটা withdrawal হাতে দেখা হয় বলে investor app-এর "Usually within an hour" লেখা বদলাতে হবে (section 9)। Admin-এর queue-তে ১ ঘণ্টার বেশি পুরোনো withdrawal হলুদ, ৬ ঘণ্টার বেশি লাল।
- Fee-র হিসাব (profit অংশের 2.5%, network fee) backend আগেই করে রাখে। Admin শুধু দেখে, বদলায় না।
- সবচেয়ে কম withdrawal $20, প্রতিটা coin আর network-এ।

### F14. Investment আর payout

**কার জন্য:** admin · **শুরু:** Investments বা Payouts

Payout নিজে থেকে হয়: মেয়াদ শেষে (`maturesAt`) backend sales data দিয়ে হিসাব করে টাকা wallet-এ দেয় ([07-portfolio.md](../backend-docs/07-portfolio.md))। Data না এলে investment `calculating` অবস্থায় থাকে। Admin-এর কাজ মূলত আটকে থাকাগুলো ছাড়ানো।

```mermaid
flowchart TD
    A[মেয়াদ শেষ] --> B{Data আছে?}
    B -->|হ্যাঁ| C["নিজে থেকে payout<br/>paid_out, notification"]
    B -->|না| D[calculating]
    D --> E{২ ঘণ্টা পার?}
    E -->|না| B
    E -->|হ্যাঁ| F["Admin dashboard: Stuck payouts<br/>company-কে data চেয়ে email"]
    F --> G{Admin}
    G -->|Data এসেছে| C
    G -->|"হাতে চালানো<br/>শেষ পাওয়া data দিয়ে"| H["Preview: প্রত্যেকে কত পাবে,<br/>লাভ বা ক্ষতি, fee"]
    H --> I[2-step code দিয়ে confirm] --> C
```

- **Investments তালিকা:** investor, product, plan, পরিমাণ, শুরু, মেয়াদ, অবস্থা, ফলাফল। Product বা investor ধরে filter।
- **Investment-এর page:** investor app-এর মতো timeline (invested, started, calculating, paid_out, renewed, cancelled), সাথে admin-এর জন্য বাড়তি তথ্য: শুরু আর শেষের unit value, হিসাবের ধাপ, কোন data ধরে হিসাব হয়েছে।
- **Admin-এর হাতের কাজ:**
  - হাতে payout চালানো (preview দেখে)
  - ১৫ মিনিট পার হওয়ার পরেও cancel করা (যেমন ভুল product-এ গেলে), পুরো টাকা ফেরত, কারণসহ
  - Auto-renew বন্ধ করা
- **Low risk-এর নিয়ম মনে রাখা:** ক্ষতি হলেও investor তার দেওয়া টাকার কম পাবে না। হাতে payout-এর preview এই নিয়ম ভাঙলে confirm বন্ধ থাকে।
- **Payout-এর ফলাফল বদলানো** সরাসরি যায় না। F8a-র correction দিয়ে হয়।

### F15. Investor account চালানো

**কার জন্য:** admin · **শুরু:** Investors → খোঁজা

- **খোঁজা:** নাম, phone, email, username, investor id, deposit address, বা transaction hash দিয়ে।
- **Investor-এর page, tab অনুযায়ী:**

  | Tab | কী আছে |
  | --- | --- |
  | Profile | নাম, phone, email, দেশ, যোগ দেওয়ার তারিখ, account-এর অবস্থা। Edit করা যায় |
  | Identity check | KYC-র অবস্থা, ছবি, ইতিহাস (F11) |
  | Wallet | চার ভাগের balance, সব লেনদেন, withdrawal address |
  | Investments | সব investment (F14) |
  | Devices | কোথা থেকে login, sign out করানো |
  | Notes | Admin-দের নিজেদের মধ্যে note (investor দেখে না) |
  | Activity | এই investor নিয়ে সব audit log |

- **Account আটকানো (freeze):**
  - আটকালে investor login করতে পারে, দেখতে পারে, কিন্তু নতুন invest, deposit, withdrawal, নতুন address কিছুই না। চলমান investment-এর payout হয়, টাকা wallet-এ জমা থাকে।
  - Investor app-এ লেখা: "Your account is on hold. Contact us." (investor app-এ নতুন, section 9)
  - কারণ লেখা বাধ্যতামূলক। খোলার সময়ও কারণ।
- **Balance edit:** admin যেকোনো investor-এর balance বাড়াতে বা কমাতে পারে।
  - Balance-এর চারটা ভাগ আছে: Available, High risk, Locked, Pending। Admin Available সরাসরি বদলায়। বাকি তিনটা investment আর deposit থেকে আসে, তাই সেগুলো বদলাতে admin সেই investment বা deposit-টাই বদলায় (F12, F14)। এতে মোট balance সবসময় লেনদেনের যোগফলের সাথে মেলে।
  - সংখ্যাটা কখনো সরাসরি overwrite হয় না। প্রতিটা edit একটা `adjustment` লেনদেন হিসেবে যোগ হয় (যেমন +$50.00 বা −$20.00)। তাই পরে দেখা যায় balance কেন আর কখন বদলেছে।
  - কারণ লেখা, 2-step code, আর পরিমাণটা আবার টাইপ করে নিশ্চিত করা লাগে।
  - Investor-এর history-তে শুধু "Adjustment" আর পরিমাণ দেখায়। **কারণ শুধু admin দেখে** (সিদ্ধান্ত), admin app-এ আর audit log-এ।
  - Balance শূন্যের নিচে নামানো যায় না।
- **অন্য সাহায্য:** 2-step sign-in reset (phone হারালে), withdrawal address-এর ২৪ ঘণ্টার অপেক্ষা তুলে দেওয়া, statement আবার তৈরি করা।
- **Account বন্ধ (close):** balance শূন্য আর কোনো চলমান investment না থাকলেই করা যায়। Data মোছা হয় না, আইনের নিয়ম অনুযায়ী রাখা থাকে।

### F15a. Admin যখন investor-এর হয়ে কাজ করে ("Act as investor")

**কার জন্য:** admin · **শুরু:** Investor page → "Act as this investor"

**সিদ্ধান্ত:** investor যা যা করতে পারে, admin-ও তাই করতে পারে।

**কীভাবে (প্রস্তাব):** admin app-এ প্রতিটা investor-কাজের জন্য আলাদা form বানানোর বদলে admin **investor app-টাই investor-এর চোখে খোলে।** এতে investor app-এর সব screen আর নিয়ম (limit, fee, estimate, cancel-এর সময়) হুবহু কাজে লাগে। পরে investor app-এ নতুন কিছু যোগ হলে admin-ও সেটা সাথে সাথে পায়, আলাদা কিছু বানাতে হয় না। Company-র ক্ষেত্রে F10-এর মতোই একই নীতি।

```mermaid
flowchart TD
    A["Investor page<br/>Act as this investor"] --> B["কারণ লেখা<br/>2-step code"]
    B --> C["নতুন tab-এ investor app খোলে<br/>এক বারের, ৩০ মিনিটের link"]
    C --> D["উপরে লাল bar:<br/>Acting as Amina Rahman · admin Arif · Stop"]
    D --> E["Investor app-এর যেকোনো কাজ<br/>invest, cancel, deposit, withdraw..."]
    E --> F{SMS code লাগে?}
    F -->|হ্যাঁ| G["Investor-এর phone-এ যায় না<br/>admin নিজের 2-step code দেয়"]
    F -->|না| H[কাজ হয়ে যায়]
    G --> H
    H --> I["Audit log: admin Arif,<br/>Amina Rahman-এর হয়ে"]
    H --> J["Investor-কে কিছু জানানো হয় না"]
```

**Investor-কে জানানো হয় না** (সিদ্ধান্ত)। Admin investor-এর হয়ে যা-ই করুক, investor কোনো notification বা email পায় না, আর investor app-এর কোথাও লেখা থাকে না যে কাজটা support করেছে। কে করেছে তা শুধু admin app-এর audit log-এ থাকে। পরে নিজে থেকে যা ঘটে (যেমন মেয়াদ শেষে payout), তার notification investor স্বাভাবিকভাবেই পায়।

Investor app-এর প্রতিটা কাজ act-as অবস্থায় যেভাবে চলবে:

| Investor-এর কাজ | Admin act-as হয়ে |
| --- | --- |
| Product দেখা, watchlist, প্রশ্ন করা | ✅ হুবহু। প্রশ্নে investor-এর নামই দেখায় |
| KYC-র ধাপ পূরণ, ছবি দেওয়া | ✅ (যেমন investor email-এ ছবি পাঠালে) |
| Deposit address দেখা | ✅ |
| Invest (যেকোনো plan, limit-এর মধ্যে যেকোনো পরিমাণ) | ✅ |
| ১৫ মিনিটের মধ্যে cancel | ✅ (১৫ মিনিট পরের cancel admin app থেকে হয়, F14) |
| Auto-renew চালু বা বন্ধ | ✅ |
| Withdraw | ✅, SMS code-এর বদলে admin-এর 2-step code। প্রতিটা withdrawal-এর মতো এটাও F13-এর queue-তে যায় |
| Withdrawal address যোগ বা মোছা | ✅; ২৪ ঘণ্টার অপেক্ষা admin চাইলে তুলে দিতে পারে, কারণসহ |
| Notification পড়া, "Mark all as read" | ❌ ইচ্ছা করে বন্ধ: admin পড়লে investor-এর notification "পড়া" দেখাত, investor আসল বার্তা হারাত |
| Email setting, 2-step sign-in চালু বা বন্ধ | ✅ |
| Device sign out | ✅ (admin-এর নিজের act-as session এই তালিকায় দেখায় না) |
| Password বদলানো | ❌ admin password জানে না বা দেখে না। দরকার হলে investor-কে reset link পাঠায় (F15) |
| Statement download | ✅ |

**নিয়ম:**
- Act-as session ৩০ মিনিট চলে, বাড়ানো যায় না, আবার শুরু করতে হয়। "Stop" চাপলে সাথে সাথে বন্ধ।
- Act-as-এর cookie investor-এর নিজের login থেকে আলাদা। Investor একই সময়ে নিজের phone-এ login থাকলে তার কিছু বদলায় না।
- Investor app-এর প্রতিটা request-এ backend জানে যে এটা admin act-as। তাই audit log-এ "admin Arif, Amina Rahman-এর হয়ে" লেখা থাকে। Investor-এর history-তে কাজটা সাধারণ লেনদেনের মতোই দেখায়।
- Account freeze থাকলেও admin act-as হয়ে কাজ করতে পারে (যেমন freeze অবস্থায় investor-এর অনুরোধে টাকা ফেরত পাঠানো)।
- Act-as শুধু investor app-এর কাজ করে। Balance edit, KYC approve, freeze এগুলো admin app-এর কাজ, act-as-এ নেই।

| বিশেষ অবস্থা | কী হয় |
| --- | --- |
| দুইজন admin একই investor-এর act-as একসাথে খোলে | দ্বিতীয়জন দেখে: "Arif is acting as this investor right now." তবু চাইলে খুলতে পারে, দুইজনের নামই log-এ |
| Act-as অবস্থায় ৩০ মিনিট শেষ | "Your session as Amina Rahman ended." admin app-এ ফেরার link |
| Withdraw এমন address-এ যেটা investor নিজে যোগ করেনি | শুধু admin-এর withdrawal review-এ (F13) হলুদ সতর্কতা: "This address was added by support, not by the investor." Investor app-এ কিছু দেখায় না |

### F16. Setting আর investor-দের বার্তা

**কার জন্য:** admin · **শুরু:** Settings, Messages

**Setting:**

| অংশ | কী বদলানো যায় | Investor app-এ কোথায় দেখায় |
| --- | --- | --- |
| Fee | Payout-এ লাভের উপর transaction fee (**শুরুতে 2.5%**); withdrawal-এ লাভের অংশের উপর fee (**শুরুতে 2.5%**); withdrawal-এর network fee (blockchain fee) **investor দেয়**, প্রতিটা coin ও network-এ কত তা এখানে বসানো | Invest review, payout, withdraw review |
| Coin আর network | প্রতিটা জোড়া (USDT/USDC × TRC20/ERC20/BEP20) deposit বা withdrawal-এর জন্য চালু বা বন্ধ, সবচেয়ে কম deposit আর withdrawal (**শুরুতে দুইটাই $20, প্রতিটা জোড়ায়**), কত confirmation, সাধারণত কত মিনিট | Deposit, withdraw, address (endpoint 36) |
| Investment-এর নিয়ম | Cancel-এর সময় (এখন ১৫ মিনিট), address-এর অপেক্ষা (এখন ২৪ ঘণ্টা) | Invest, cancel, address |
| Emergency | F7-এর তিনটা switch আর বার্তা | সব screen |
| Legal | Terms, risk warning-এর version | Public site, register |

- Fee বদলালে **শুধু নতুন investment আর withdrawal-এ খাটে**। পুরোনো investment তার শুরুর সময়ের fee ধরে payout পায়।
- প্রতিটা setting-এর পরিবর্তন ভবিষ্যতের তারিখ থেকে শুরু করানো যায় ("from 1 Jan, 00:00 UTC")।

**Investor-দের বার্তা:**
- নির্দিষ্ট দলকে notification পাঠানো: সবাই, একটা product-এর investor, KYC বাকি এমন সবাই, ইত্যাদি।
- পাঠানোর আগে preview আর কতজন পাবে তা দেখায়।
- একবার পাঠালে ফেরানো যায় না, তাই দুইবার নিশ্চিত করতে হয়।
- Investor app-এর notification-এর নিয়ম মানতে হবে: শিরোনাম ৬০ অক্ষর, লেখা ১৪০ অক্ষর, plain text।

### F17. Audit log

**কার জন্য:** admin (সব), company owner (নিজের company-র) · **শুরু:** Audit log, বা যেকোনো জিনিসের Activity tab

প্রতিটা entry-তে থাকে:

| Field | উদাহরণ |
| --- | --- |
| কখন | 1 Dec 2026, 15:17:04 |
| কে | Arif (admin) |
| কার হয়ে | Dhaka Tea Co (F10-এর সময়) |
| কী করেছে | `campaign.pause` |
| কোন জিনিসে | Premium tea blend |
| আগে → পরে | `status: live → paused` |
| কেন | "Stock ran out at the factory." |
| কোথা থেকে | IP, device |

- কেউ মুছতে বা বদলাতে পারে না।
- কে, কী, কোন জিনিস, তারিখ দিয়ে filter। CSV export।
- KYC-র ছবি খোলা, investor-এর তথ্য দেখাও লেখা থাকে (শুধু বদলানো না)।

### F18. Testing control

**কার জন্য:** admin · **শুরু:** Investment বা investor page, শুধু test environment-এ

Product-এর মেয়াদ ২৪ ঘণ্টা বা ৭/১৫ দিন, test করতে অপেক্ষা করা যায় না। তাই test environment-এ বাড়তি কিছু button থাকে:

| Button | কী করে |
| --- | --- |
| Mature now | এই investment-এর মেয়াদ এখনই শেষ ধরে |
| Pay out now | এখনই payout হিসাব করে চালায় |
| Fake deposit | এই investor-এর wallet-এ নির্দিষ্ট পরিমাণের deposit এসেছে ধরে নেয়, `pending` থেকে `completed` পর্যন্ত |
| Generate sales data | একটা product-এর জন্য গত ৯০ দিনের নমুনা data বানায় |
| Approve KYC instantly | ছবি ছাড়াই approve |

- এগুলো **production-এ দেখায়ই না, আর backend-ও production-এ এই কাজ ফিরিয়ে দেয়।** শুধু admin UI-তে লুকানো যথেষ্ট না।
- Test environment-এর প্রতিটা screen-এর উপরে হলুদ bar: "Test environment. Money here isn't real."।

---

### F19. টাকার প্রবাহ, reserve fund আর company-র হিসাব

**কার জন্য:** admin (সব), company owner (নিজের হিসাব দেখা) · **শুরু:** Money → Treasury, বা company-র Funding tab

**সিদ্ধান্ত:**
1. **Investor-এর invest করা টাকা product-এর নামে freeze হয়ে থাকে।** Platform-এর কাছেই থাকে, company-কে যায় না। Cancel বা payout হলে freeze খোলে।
2. **Company টাকা পায় platform-এর আলাদা reserve fund থেকে।** Admin reserve fund-এর wallet থেকে company-কে টাকা পাঠায়, তারপর এখানে লিখে রাখে।
3. **লাভের ভাগ company platform-কে পাঠায়, admin সেটা হাতে লিখে রাখে।** সেই টাকা reserve fund-এ যায়।
4. **Low risk-এর ক্ষতি আর "Not recovered" টাকা platform বহন করে**, reserve fund থেকে।
5. Fee (2.5% + 2.5%) platform-এর আয়ে যায়।

```mermaid
flowchart LR
    INV["Investor-এর Available"] -->|invest| POOL["Product pool<br/>product-এর নামে freeze"]
    POOL -->|cancel, বা payout-এ মূল টাকা| INV
    RES["Reserve fund<br/>platform-এর নিজের টাকা"] -->|admin পাঠায়| CO[Company]
    CO -->|লাভের ভাগ, admin লেখে| RES
    RES -->|"payout-এর লাভ, low risk-এর ক্ষতি,<br/>not recovered"| INV
    POOL -->|investor-এর ক্ষতি| RES
    INV -->|fee| REV[Platform-এর আয়]
```

**Payout-এ টাকা কোথা থেকে আসে:**
- মূল টাকা (যা invest করেছিল) আসে product-এর freeze করা pool থেকে।
- লাভ আসে reserve fund থেকে।
- High risk-এ ক্ষতি হলে investor যা কম পায়, সেটা pool থেকে reserve fund-এ যায়।
- Low risk-এ ক্ষতি হলেও investor পুরো টাকা পায়, তাই সেই ক্ষতি platform-এর।

**Admin-এর Treasury screen-এ যা দেখায়:**
- Reserve fund কত আছে, platform-এর আয় কত, product-গুলোতে মোট কত freeze আছে, company-গুলোকে মোট কত পাঠানো হয়েছে।
- কোন product-এ কত freeze।
- Platform-এর খরচ: Low risk-এর ক্ষতি, Not recovered, কম দেওয়া payout পূরণ।
- **কোন company লাভের ভাগ দিতে দেরি করছে** (কোনো সময় শেষ হওয়ার ৭ দিন পরেও টাকা আসেনি)।
- **Reserve fund কমে গেলে সতর্কতা** (সীমা admin বসায়), আর সব admin-কে email।
- সব লেনদেনের ledger। প্রতি ঘণ্টায় backend মিলিয়ে দেখে হিসাব ঠিক আছে কিনা; না মিললে সব admin-কে email।

**Admin যা লিখে রাখে (সবগুলোতে 2-step code আর কারণ লাগে):**

| কাজ | কী লেখে |
| --- | --- |
| Company-কে টাকা পাঠানো | কোন product-এর জন্য, কত, কোন coin ও network, address, transaction hash |
| Company থেকে লাভের ভাগ পাওয়া | কোন product, কোন সময়ের, কত, transaction hash বা reference |
| Reserve fund-এ টাকা যোগ বা তোলা | কত, reference |
| Platform-এর আয় reserve-এ নেওয়া বা বাইরে তোলা | কত, কোথায় |
| ভুল entry ঠিক করা | উল্টো entry, কারণসহ; কিছু মোছা হয় না |

**Company-র Funding page:** company দেখে তাকে কত পাঠানো হয়েছে, লাভের ভাগ বাবদ কত দেওয়ার কথা, কত দিয়েছে, কত বাকি। Company নিজে কিছু লিখতে পারে না।

**Company টাকা না দিলে:** investor-দের payout তবুও সময়মতো হয়, reserve fund থেকে। Company "দেরি করছে" তালিকায় আসে; admin ঠিক করে কী করবে (কথা বলা, campaign pause)।

Investor এর কিছুই দেখে না; investor app-এ কিছু বদলায় না। পুরো হিসাব backend docs-এ: [09-money-flow.md](backend-docs/09-money-flow.md)।

## ৬. Screens

প্রথমে desktop layout, তারপর phone-এ কী বদলায়। Wireframe শুধু গঠন দেখায়; রং আর font `DESIGN.md` থেকে আসবে।

### Admin dashboard

```
┌──────────────┬────────────────────────────────────────────────────────────┐
│ VESTORA      │ Dashboard                                   Arif ▾         │
│ Admin        ├────────────────────────────────────────────────────────────┤
│              │ ┌─ Waiting for you ────────────────────────────────────┐   │
│ Dashboard    │ │ 3 company applications · 2 product reviews           │   │
│ Inbox    (12)│ │ 1 resume request · 1 paused by company · 4 ID checks │   │
│              │ │ 2 withdrawals · 1 stuck payout          Open inbox → │   │
│ COMPANIES    │ └──────────────────────────────────────────────────────┘   │
│ Applications │                                                            │
│ Companies    │ ┌ Invested now ┐ ┌ Investors ─┐ ┌ Today in ──┐ ┌ Today out ┐ │
│              │ │ $1,240,500   │ │ 3,214      │ │ $48,200    │ │ $21,940   │ │
│ PRODUCTS     │ └──────────────┘ └────────────┘ └────────────┘ └───────────┘ │
│ Products     │                                                            │
│ Campaigns    │ ┌─ Needs attention ────────────────────────────────────┐   │
│ Sales data   │ │ ⚠ Data late: Premium tea blend (2h)                  │   │
│              │ │ ⚠ Unanswered for 48h: 5 questions                    │   │
│ INVESTORS    │ │ ⚠ Deposits pending over 1h: 2                        │   │
│ ...          │ └──────────────────────────────────────────────────────┘   │
│              │                                                            │
│ PLATFORM     │ ┌─ Live campaigns ─────────────────────────────────────┐   │
│ Settings     │ │ Premium tea blend   Dhaka Tea Co   64% ▓▓▓▓▓░░  Live │   │
│ Audit log    │ │ Solar kits          SunHarvest     100%        Full  │   │
│              │ └──────────────────────────────────────────────────────┘   │
└──────────────┴────────────────────────────────────────────────────────────┘
```

Phone-এ: বাম menu-র জায়গায় উপরে menu button। কার্ডগুলো এক কলামে, "Waiting for you" সবার উপরে।

### Inbox

সব অপেক্ষায় থাকা কাজ এক তালিকায়। Company-র নিজে করা pause আর পুরোনোগুলো আগে।

```
┌────────────────────────────────────────────────────────────────────────┐
│ Inbox                                                                  │
│ [All 12] [Applications 3] [Products 2] [Requests 1] [KYC 4] [Money 3]  │
├────────────────────────────────────────────────────────────────────────┤
│ ● PAUSED  Paused by company · Premium tea blend · Dhaka Tea Co  12 min │
│           "Fire at the factory."                      [Review]         │
│ ● 22h     Identity check · Amina Rahman · Passport            [Review] │
│ ● 3 days  Company application · SunHarvest Ltd · BD           [Review] │
│   1h      Withdrawal · $4,200.00 · Karim H. · first withdrawal [Review]│
│   ...                                                                  │
└────────────────────────────────────────────────────────────────────────┘
```

Review খুললে পাশে একটা panel খোলে (desktop) বা নতুন page (phone)। Approve বা Reject করার পর পরেরটা নিজে থেকে খোলে।

### Product page (admin আর company একই)

```
┌────────────────────────────────────────────────────────────────────────┐
│ ← Products                                                             │
│ Premium tea blend · Dhaka Tea Co                     [Live] [Preview]  │
│ [Details] [Campaign] [Sales data] [Updates] [Questions] [Activity]     │
├────────────────────────────────────────────────────────────────────────┤
│ Campaign                                                               │
│ ┌──────────────────────────────────────────────────────────────────┐   │
│ │ Status        Paused (by Rahim, owner, 12 min ago)               │   │
│ │ Raised        $32,000.00 of $50,000.00   ▓▓▓▓▓▓▓░░░░  64%        │   │
│ │ Investors     214                                                │   │
│ │ Opens         20 Nov 2026, 9:00 am                               │   │
│ │ Closes        5 Dec 2026, 1:00 pm      (in 3 days)               │   │
│ │ Running now   $18,400.00 in 96 investments                       │   │
│ └──────────────────────────────────────────────────────────────────┘   │
│                                                                        │
│ [Resume campaign]  [Change target or dates]   [Close campaign]         │
│                                                                        │
│ Requests                                                               │
│ Resume · asked by Rahim (owner) · 5 min ago · Waiting for admin        │
│                                          [Approve] [Reject]  ← admin   │
└────────────────────────────────────────────────────────────────────────┘
```

Company দেখলে Approve/Reject থাকে না, তার জায়গায় "Cancel request" থাকে। Button-এর লেখা বদলায়: pause দুইজনের জন্যই "Pause campaign" (সাথে সাথে হয়); resume company-র জন্য "Ask to resume", admin-এর জন্য "Resume campaign"।

### Pause-এর confirm dialog (admin)

```
┌─────────────────────────────────────────────────┐
│ Pause Premium tea blend?                        │
│                                                 │
│ • New investments stop now.                     │
│ • 96 running investments ($18,400.00) keep      │
│   running and pay out as normal.                │
│ • 41 set to auto-renew will return to wallets.  │
│ • 312 people watching it will be told.          │
│                                                 │
│ Reason (shown in the audit log)                 │
│ ┌─────────────────────────────────────────────┐ │
│ │ Stock ran out at the factory.               │ │
│ └─────────────────────────────────────────────┘ │
│                                                 │
│               [Keep it live]  [Pause campaign]  │
└─────────────────────────────────────────────────┘
```

### Sales data

```
┌────────────────────────────────────────────────────────────────────────┐
│ Sales data · Premium tea blend                                         │
│ Last data: today, 2:00 pm   ● On time        [Add data] [Upload CSV]   │
├────────────────────────────────────────────────────────────────────────┤
│ [chart: revenue by day, last 30 days]                                  │
├────────────────────────────────────────────────────────────────────────┤
│ Period       Units   Revenue     Profit     To investors  Paid out?    │
│ 1 Dec        281     $1,405.00   $252.90    $101.16       No   [Edit]  │
│ 30 Nov       265     $1,325.00   $238.50    $95.40        Yes  [Fix…]  │
│ ...                                                                    │
└────────────────────────────────────────────────────────────────────────┘
```

"Paid out? Yes" লেখা সারিতে Edit থাকে না, থাকে "Fix…", যেটা F8a-র correction খোলে।

### CSV upload-এর preview

```
┌────────────────────────────────────────────────────────────────────────┐
│ Check before saving · sales-nov.csv                                    │
│ 30 rows · 28 new · 1 changes existing · 1 error                        │
├────────────────────────────────────────────────────────────────────────┤
│ ✕ Row 14  revenue "12,40O" isn't a number                              │
│ ⚠ Row 22  revenue is 4× the 30-day average                             │
│ ~ Row 3   28 Nov: revenue $1,200.00 → $1,250.00                        │
├────────────────────────────────────────────────────────────────────────┤
│ Fix the error and upload again, or save the 29 good rows.              │
│                          [Upload again]  [Save 29 rows]                │
└────────────────────────────────────────────────────────────────────────┘
```

### Investor page

```
┌────────────────────────────────────────────────────────────────────────┐
│ ← Investors                                                            │
│ Amina Rahman · inv_7a21 · BD · joined 3 Nov 2026     [Active] [Freeze] │
│ [Profile] [Identity check] [Wallet] [Investments] [Devices] [Notes]    │
├────────────────────────────────────────────────────────────────────────┤
│ Wallet                                                                 │
│ Total $5,240.00   Available $650.00   High risk $590.00                │
│ Locked $4,000.00   Pending $0.00                  [Adjust balance]     │
│                                                                        │
│ Date      Type        Amount       Status      Reference               │
│ 1 Dec     Payout      +$1,019.90   Completed   inv_8f2c                │
│ 30 Nov    Invest      −$1,000.00   Completed   inv_8f2c                │
│ ...                                                                    │
└────────────────────────────────────────────────────────────────────────┘
```

### Company dashboard

```
┌──────────────┬────────────────────────────────────────────────────────────┐
│ Dhaka Tea Co │ Dashboard                                  Rahim ▾         │
│              ├────────────────────────────────────────────────────────────┤
│ Dashboard    │ ┌─ To do ──────────────────────────────────────────────┐   │
│ Products     │ │ Send today's sales data (due 3:00 pm)                │   │
│ Sales data   │ │ 2 questions waiting for an answer                    │   │
│ Updates      │ │ Admin asked for changes on "Green tea"               │   │
│ Questions (2)│ └──────────────────────────────────────────────────────┘   │
│ Requests     │                                                            │
│ Profile      │ ┌ Raised ──────┐ ┌ Investors ─┐ ┌ Paid to investors ────┐  │
│ Team         │ │ $32,000.00   │ │ 214        │ │ $18,600.00 all time   │  │
│ Activity     │ └──────────────┘ └────────────┘ └───────────────────────┘  │
│              │                                                            │
│              │ Products                                                   │
│              │ Premium tea blend   Live     64%   closes in 3 days        │
│              │ Green tea           Changes requested                      │
└──────────────┴────────────────────────────────────────────────────────────┘
```

### বাকি screen-গুলো (সংক্ষেপে)

| Screen | কী থাকে |
| --- | --- |
| Applications | আবেদনের তালিকা (অবস্থা, দেশ, sector, কত টাকা চায়, কতদিন পড়ে আছে), খুললে F2 |
| Companies | তালিকা: নাম, অবস্থা (active, suspended), product সংখ্যা, মোট তোলা টাকা। Company page-এ profile, team, products, activity, "Act as this company" |
| Company profile | Investor app-এর company page-এর সব field ([04-browse.md](../backend-docs/04-browse.md) endpoint 31): logo, about, দেশ, প্রতিষ্ঠার বছর, কর্মী, বিক্রির মাধ্যম, documents। Verified badge শুধু admin দিতে পারে |
| Team | সদস্যদের তালিকা, role, শেষ login, invite, সরানো |
| Products | তালিকা: নাম, company, অবস্থা, তোলা %, শেষের তারিখ। Filter: অবস্থা, company, plan |
| Requests | Company-র সব অনুরোধ (product review, pause, resume, target, correction) আর তাদের অবস্থা |
| Identity checks | F11-এর queue |
| Deposits, Withdrawals | F12, F13-এর তালিকা আর filter |
| Investments, Payouts | F14। Payouts-এ "Stuck" tab আলাদা |
| Treasury | F19: balance, product অনুযায়ী freeze, platform-এর খরচ, দেরি করা company, ledger, reserve-এ যোগ বা তোলা |
| Company-র Funding (admin-এর company page-এ tab, company-র নিজের menu-তে page) | F19: পাঠানো, দেওয়ার কথা, পাওয়া, বাকি; admin এখানে পাঠানো আর পাওয়া লেখে |
| Messages | পাঠানো বার্তার তালিকা, নতুন বার্তা (F16) |
| Settings | F16-এর সব অংশ, F7-এর Emergency |
| Admins | Admin-দের তালিকা, invite, বন্ধ করা, 2-step reset |
| Audit log | F17 |

### প্রতিটা screen-এর অবস্থা

প্রতিটা screen-এ এই চারটা অবস্থা design করা থাকবে:
- **Loading:** চূড়ান্ত layout-এর মতো skeleton, table-এ ১০টা ধূসর সারি
- **Empty:** একটা লাইন আর পরের কাজের button ("No products yet. [Create a product]")
- **Error:** কী হয়েছে আর "Try again"
- **অধিকার নেই:** 404 (section 4)

---

## ৭. Desktop-first নিয়ম

Investor app phone-first; admin উল্টো, কারণ admin বেশিরভাগ সময় computer-এ বসে বড় তালিকা নিয়ে কাজ করে।

| # | নিয়ম | কীভাবে |
| --- | --- | --- |
| 1 | 1280 px-এ design শুরু | Table-এর পুরো কলাম 1280-এ দেখা যায় |
| 2 | চারটা width-এ পরীক্ষা | 360, 768, 1280, 1920 px |
| 3 | Phone-এ মূল কাজ চলে | Inbox, approve/reject, pause, investor খোঁজা phone-এ পুরো চলে। Phone-এ table সারির বদলে card হয়ে যায় |
| 4 | Table | Sort, filter, search, column বাছাই, page প্রতি ২৫/৫০/১০০, CSV export। Filter URL-এ থাকে, যাতে link পাঠানো যায় |
| 5 | Keyboard | `/` চাপলে search, `j`/`k` দিয়ে Inbox-এ উপর-নিচ, `a` approve, `r` reject (confirm dialog তবু খোলে) |
| 6 | ঘন কিন্তু পড়া যায় | Table-এর সারি 44 px, text 14 px; input 16 px (phone-এ zoom যাতে না হয়) |
| 7 | একটা প্রধান কাজ | প্রতিটা view-তে একটাই প্রধান button |
| 8 | সংখ্যা লাফায় না | সব টাকার সংখ্যায় `.tabular`, ডানে সাজানো |
| 9 | Server first | Page server component; শুধু form, dialog, chart আর table-এর interaction client component |
| 10 | পুরোনো data দেখানো যায় না | টাকার তালিকা খোলার সময় নতুন করে পড়ে; ৩০ সেকেন্ড পর পর Inbox-এর সংখ্যা update হয় |

### গতি

| মাপ | লক্ষ্য |
| --- | --- |
| প্রথম screen দেখা (desktop, অফিসের internet) | ১.৫ সেকেন্ডের কম |
| ১,০০০ সারির table-এ filter | ২০০ ms-এর কম (server-এ filter, page করে আনা) |
| প্রতিটা route-এর JavaScript (gzip) | ২০০ kB-এর কম; chart library শুধু sales data আর dashboard-এ |

---

## ৮. লেখা, নিশ্চিতকরণ আর নিরাপত্তা

### নিশ্চিত করার তিন স্তর

| স্তর | কোন কাজে | কী লাগে |
| --- | --- | --- |
| ১. সাধারণ | Profile edit, update লেখা, উত্তর দেওয়া, draft save | কিছু না; save হলে ছোট toast "Saved", আর undo ১০ সেকেন্ড |
| ২. Investor-এর উপর প্রভাব | Product প্রকাশ, pause/resume, KYC সিদ্ধান্ত, প্রশ্ন লুকানো, account freeze, অনুরোধ approve | Confirm dialog, কী হবে তা সংখ্যাসহ লেখা, কারণ লেখা |
| ৩. টাকা বা ফেরানো যায় না | Withdrawal approve, balance adjust, হাতে payout, deposit reverse, campaign close, kill switch, বার্তা পাঠানো, fee বদল | স্তর ২ + 2-step code + নাম বা পরিমাণ আবার টাইপ করা |

### লেখার নিয়ম

Investor app-এর নিয়মই মানা হবে, সাথে admin-এর জন্য কয়েকটা:

| নিয়ম | উদাহরণ |
| --- | --- |
| Button বলে কী করবে | "Pause campaign", "Approve $4,200.00 withdrawal", "Reject identity check"; কখনো "Submit" বা "OK" না |
| Confirm dialog বলে ফলাফল | "96 running investments keep running." কখনো "Are you sure?" একা না |
| টাকা সবসময় `$` আর দুই দশমিক | "$1,019.90" |
| Investor যে লেখা দেখবে তা আলাদা করে চিহ্নিত | Reject-এর কারণের ঘরের উপরে: "The investor sees this." |
| সময় admin-এর নিজের time zone-এ, পাশে UTC | "1 Dec, 9:17 pm (15:17 UTC)" |
| অবস্থা কখনো শুধু রং দিয়ে না | Badge-এ লেখা থাকে: "Live", "Paused", "Waiting" |

### নিরাপত্তা

- 2-step code সবার জন্য বাধ্যতামূলক (F1)।
- Admin app-এর subdomain search engine-এ আসে না (`noindex`, `robots.txt`)।
- Admin যেকোনো জায়গা থেকে login করতে পারে, IP-এর কোনো সীমা নেই (সিদ্ধান্ত)। তাই 2-step code বাধ্যতামূলক, আর নতুন device বা দেশ থেকে login হলে সব admin-কে email যায় (F1)।
- Company-র API শুধু তার নিজের data ফেরত দেয়। Backend প্রতিটা request-এ company id যাচাই করে, শুধু UI-তে লুকানো যথেষ্ট না।
- Investor-এর ব্যক্তিগত তথ্য (phone, email, ঠিকানা) admin-এর তালিকায় আংশিক লুকানো থাকে (`+880 17•• •••678`), খুললে পুরো দেখায় আর audit log-এ যায়।
- টাকার রেকর্ড কখনো মোছা হয় না (নিয়ম ৫)।
- Session cookie `HttpOnly`, `Secure`, `SameSite=Strict`।

---

## ৯. Investor app-এ যা বদলাতে হবে

Investor repo-তে (`unkown-client`) ছোট কয়েকটা কাজ, admin-এর step-গুলোর সাথে সাথে:

| বদল | কেন | কোন step-এর সাথে | কোথায় |
| --- | --- | --- | --- |
| Campaign status-এ `paused` যোগ: product card আর page-এ "Paused" badge, invest button-এর জায়গায় "Paused by the company. Current investments keep running." | এখন অচেনা status `closed` হিসেবে দেখায়, তাই investor "Closed" দেখত | Step 3 | `src/lib/api/schemas/browse.ts`, `src/lib/browse/format.ts`, product card ও page |
| Invest-এর error: `campaign_paused` (409) | Review-এর সময় pause হলে আলাদা বার্তা | Step 3 | `src/hooks/invest/useInvestScreens.ts` |
| নতুন notification type: `campaign_resumed`, `renew_skipped`, `platform_message` | Auto-renew হয়নি কেন, product আবার খুলেছে | Step 3 | Notifications |
| Account on hold: `account_frozen` (403) আর একটা banner | F15 | Step 5 | App shell |
| Act-as: এক বারের link থেকে session, উপরে লাল "Acting as … · Stop" bar, SMS code-এর জায়গায় admin-এর 2-step code, act-as অবস্থায় notification "পড়া" না করা। Act-as-এর কাজে investor-কে কোনো notification বা email যায় না (backend) | F15a | Step 5 | `src/proxy.ts`, app shell, wallet ও account-এর code step, notifications |
| লেনদেনের নতুন নাম "Adjustment" আর "Payout correction", শুধু পরিমাণ (কারণ ছাড়া) | F15, F8a | Step 5, 7 | Wallet history |
| লেনদেনের নতুন type: `adjustment`, `payout_adjustment` | F15, F8a | Step 6, 7 | Wallet history; এখন অচেনা type "Other" হিসেবে দেখায় |
| প্রশ্নোত্তরে "Edited" | F9 | Step 4 | Product-এর Questions tab |
| সব screen-এর উপরে platform-এর বার্তা | F7 | Step 8 | App shell |
| Fees page আর FAQ আবার লেখা: payout-এ লাভের উপর 2.5% transaction fee, withdrawal-এ লাভের অংশের উপর 2.5% | Fee-র হার এখন জানা; এটা investor plan-এর একটা known gap ছিল। পরে setting থেকে পড়বে (F16) | এখনই করা যায় | Public site, `data/site.ts`, `lib/fees/payout.ts` |
| Withdraw-এর সময়ের লেখা: "Usually within an hour" → "We check every withdrawal. Usually within a few hours." | প্রতিটা withdrawal admin approve করে (F13) | Step 6 | Withdraw review, withdrawal-এর transaction page |
| ভুল network আর কম পরিমাণের সতর্কতা পাকা করা: "Send only USDT on Tron (TRC-20). Coins sent on another network are lost and can't be recovered." আর "The smallest deposit is $20. Anything less is lost and can't be returned." | ভুল network-এর deposit উদ্ধার হয় না, $20-এর কম যোগ বা ফেরত হয় না (F12) | এখনই করা যায় | Deposit screen |
| Withdraw review-এ network fee সবসময় investor-এর খরচ হিসেবে: "Network fee −$1.00"; "We pay it" লেখাটা আর লাগবে না | Network fee investor দেয় (F16) | Step 6 | Withdraw review |
| সবচেয়ে কম deposit আর withdrawal $20 | Backend endpoint 36 থেকে আসে, app-এ কিছু বদলাতে হয় না; শুধু backend-কে $20 বসাতে হবে | Step 6 | — |

---

## ১০. যা মাপা হবে

| মাপ | লক্ষ্য |
| --- | --- |
| Company-র আবেদনের সিদ্ধান্ত | ৩ কাজের দিনের মধ্যে |
| Product review | ২ কাজের দিনের মধ্যে |
| Company-র নিজে করা pause admin-এর দেখা | ১ ঘণ্টার মধ্যে |
| সাধারণ pause বা resume অনুরোধ | ২৪ ঘণ্টার মধ্যে |
| KYC-র সিদ্ধান্ত | ২৪ ঘণ্টার মধ্যে (investor app-এর লক্ষ্য) |
| Admin-এর কাছে আসা withdrawal | ১ ঘণ্টার মধ্যে |
| "Calculating"-এ আটকে থাকা payout | ২ ঘণ্টার বেশি একটাও না |
| দেরিতে আসা sales data | সপ্তাহে প্রতি product-এ ১ বারের কম |
| ৪৮ ঘণ্টার বেশি উত্তর বাকি থাকা প্রশ্ন | ০ |

এগুলো admin dashboard-এর "Needs attention" অংশে দেখায়।

---

## ১১. Components

Folder-এর নাম `docs/structure.md`-এর নিয়মে: প্রতিটা feature-এর একই নাম `components/`, `hooks/`, `lib/`, `types/` আর `actions/`-এ।

| Folder | Components |
| --- | --- |
| `components/ui` | `DataTable` (sort, filter, page, column বাছাই, phone-এ card), `FilterBar`, `StatusBadge`, `StatCard`, `Tabs`, `Dialog`, `ConfirmDialog` (কারণ আর 2-step code সহ), `Drawer` (পাশের panel), `Toast` (undo সহ), `EmptyState`, `ErrorState`, `Skeleton`, `MoneyInput`, `DateTimeInput`, `FileUpload`, `CsvUpload` |
| `components/shell` | `ConsoleShell`, `SideNav`, `TopBar`, `ActingAsBar`, `TestEnvironmentBar` |
| `components/inbox` | `InboxList`, `InboxItem`, `ReviewPanel` |
| `components/companies` | `ApplicationReview`, `CompanyForm`, `TeamList`, `InviteForm` |
| `components/products` | `ProductForm`, `ProductPreview` (investor app-এর মতো দেখায়), `CampaignPanel`, `RequestList`, `FieldComment` |
| `components/sales` | `SalesTable`, `SalesForm`, `CsvPreview`, `CorrectionForm`, `SalesChart` |
| `components/content` | `UpdateForm`, `QuestionList`, `AnswerForm` |
| `components/investors` | `InvestorHeader`, `KycReview`, `DocumentViewer`, `WalletTab`, `AdjustBalanceDialog`, `DeviceList`, `NotesList` |
| `components/money` | `DepositList`, `WithdrawalReview`, `InvestmentTimeline`, `PayoutPreview` |
| `components/settings` | `FeeSettings`, `NetworkSettings`, `EmergencySwitches`, `MessageComposer` |
| `components/audit` | `AuditList`, `AuditEntry`, `DiffView` (আগে → পরে) |

Hooks আর pure helper, test সহ:
- `hooks/auth`: `useSession`, `useStepUp` (টাকার কাজের আগে 2-step code)
- `hooks/tables`: `useTableQuery` (filter URL-এ রাখে)
- `lib/permissions`: কোন role কোন কাজ পারে (section 2-এর table)
- `lib/csv`: CSV পড়া আর সারি যাচাই
- `lib/money`: টাকা দেখানো (investor repo-র `formatCents`-এর মতো)

---

## ১২. Build order

প্রতিটা step শেষ ধরা হবে যখন তার screen-গুলো চারটা width-এ loading, empty, error আর "অধিকার নেই" অবস্থাসহ কাজ করে; admin আর company দুই role দিয়েই পরীক্ষা হয়েছে; আর hooks ও `lib/`-এর test আছে।

| Step | কাজ | Flow | শেষ যখন |
| --- | --- | --- | --- |
| 1 | নতুন repo, login, 2-step, role, `ConsoleShell`, permission-এর নিয়ম, audit log-এর ভিত্তি, `ui` component | F1, F17 (লেখা) | Admin আর company login করে নিজের menu দেখে; company admin-এর page-এ গেলে 404; প্রতিটা login audit log-এ |
| 2 | Applications, companies, invite, team, "Act as" | F2, F3, F4, F10 | একটা আবেদন approve থেকে owner-এর প্রথম login আর member যোগ পর্যন্ত পুরো পথ চলে |
| 3 | Product, review, প্রকাশ, campaign, on/off অনুরোধ, kill switch। Investor app-এ `paused` | F5, F6, F7 | Company product বানায়, admin অনুমোদন দেয়, investor app-এ দেখায়; pause অনুরোধ approve হলে investor app-এ "Paused" |
| 4 | Sales data, CSV, correction, update, প্রশ্নোত্তর | F8, F8a, F9 | Data দিলে investor app-এর chart আর Sales tab বদলায়; payout হয়ে যাওয়া দিন সরাসরি বদলানো যায় না |
| 5 | Investor তালিকা ও page, KYC queue, freeze, balance edit, act-as investor | F11, F15, F15a | KYC approve করলে investor invest করতে পারে; reject করলে সঠিক ধাপে ফেরে; freeze করলে নতুন কাজ বন্ধ; balance edit history-তে "Adjustment" হিসেবে আসে; act-as হয়ে admin invest আর withdraw করতে পারে, investor কোনো notification পায় না |
| 6 | Deposit, withdrawal, coin ও network setting, balance adjust | F12, F13, F16 (অংশ) | প্রতিটা withdrawal admin-এর queue-তে আসে; approve আর reject দুইটাই investor app-এ ঠিক দেখায়; network বন্ধ করলে deposit screen-এ "Paused" |
| 7 | Investment, payout, stuck payout, testing control, treasury আর company funding | F14, F18, F19 | Test environment-এ invest → "Mature now" → payout → withdraw পুরো পথ এক ঘণ্টায় চলে; প্রতিটা ধাপের পর ledger মেলে |
| 8 | Setting, বার্তা, dashboard-এর সংখ্যা, audit log screen, inbox | F16, F17 | Dashboard আর Inbox সব অপেক্ষায় থাকা কাজ দেখায়; fee বদলালে শুধু নতুন investment-এ খাটে |
| 9 | গতি, accessibility, লেখা আর permission যাচাই | সব | প্রতিটা route-এ company দিয়ে ঢোকার চেষ্টা ব্যর্থ হয়; keyboard দিয়ে সব কাজ করা যায়; speed-এর লক্ষ্য পূরণ |

Step 1 থেকেই audit log-এ লেখা শুরু হবে, কারণ পরে যোগ করলে আগের কাজের রেকর্ড থাকবে না। Audit log দেখার screen Step 8-এ।

Backend যতদিন admin endpoint না দেয়, ততদিন প্রতিটা step একটা অস্থায়ী mock API দিয়ে পরীক্ষা হবে (investor app-এর মতো), আর কাজ শেষে mock সরিয়ে ফেলা হবে।

---

## ১৩. Backend docs

Backend developer-এর জন্য লেখা হয়ে গেছে: [backend-docs/](backend-docs/README.md)। Investor-এর `docs/backend-docs`-এর একই ধাঁচে, English-এ: প্রতিটা endpoint, shape, error code, আর "কাজ ঠিক হলো কিনা কীভাবে যাচাই করবেন"। README-তে investor API-তে কী কী বদলাবে, তার আলাদা একটা table আছে।

| File | কী থাকবে |
| --- | --- |
| [00-rules.md](backend-docs/00-rules.md) | Investor docs-এর সব নিয়ম (cents, cursor, error shape), সাথে: admin আর company auth, 2-step, step-up code, permission-এর নাম, company id যাচাই, audit log-এ কী লিখতে হবে |
| [01-auth-roles-audit.md](backend-docs/01-auth-roles-audit.md) | Login, invite, session, admin ও company user, audit log পড়া |
| [02-companies.md](backend-docs/02-companies.md) | Application, company, team, act-as |
| [03-products-campaigns.md](backend-docs/03-products-campaigns.md) | Product, review, campaign status (`paused` সহ), request, kill switch, investor app-এ কী বদলায় |
| [04-sales-content.md](backend-docs/04-sales-content.md) | Sales data, CSV, unit value-র সূত্র (প্রতিটা ধরনের হিসাব আলাদা করে), candle edit, recalculate, correction, update, প্রশ্নোত্তর |
| [05-investors-kyc.md](backend-docs/05-investors-kyc.md) | Investor খোঁজা, profile, freeze, KYC সিদ্ধান্ত, act-as session (link, token, investor API-তে admin-এর 2-step code মানা, audit) |
| [06-wallet-ops.md](backend-docs/06-wallet-ops.md) | Deposit, withdrawal-এর নিয়ম ও সিদ্ধান্ত, adjustment, coin ও network setting |
| [07-investments-payouts.md](backend-docs/07-investments-payouts.md) | Investment, হাতে payout, stuck, testing control |
| [08-settings-dashboard.md](backend-docs/08-settings-dashboard.md) | Fee, limit, emergency, বার্তা, dashboard-এর সংখ্যা, inbox, সব email |
| [09-money-flow.md](backend-docs/09-money-flow.md) | Freeze করা investor-এর টাকা, reserve fund, company-কে পাঠানো ও পাওয়া, ledger |

---

## ১৪. সিদ্ধান্ত আর খোলা প্রশ্ন

### যা ঠিক হয়ে গেছে (১ ডিসেম্বর ২০২৬)

| বিষয় | সিদ্ধান্ত | এই plan-এ |
| --- | --- | --- |
| Repo | Admin আলাদা repo-তে। নাম আর জায়গা client ঠিক করবেন | উপরের table |
| Subdomain | Admin `adminzx.`, company `company.`, একই app | Section 4 |
| Company portal | Admin-এর সাথে একই app-এ, role দিয়ে ভাগ | Section 2, 4 |
| Admin-এর ক্ষমতা | সব কিছু করতে পারে, সব data edit করতে পারে | নিয়ম ১ |
| Company-র কাজ | Company যা করে, admin-ও তা করতে পারে | নিয়ম ২, F10 |
| Campaign pause | Company সাথে সাথে করতে পারে, অনুমোদন লাগে না | F6 |
| Campaign resume | Company অনুরোধ করে, admin-এর অনুমোদন লাগে | F6 |
| Update আর প্রশ্নের উত্তর | সরাসরি প্রকাশ, অনুমোদন লাগে না | F9 |
| Sales data | Company দিলে সরাসরি বসে | F8 |
| Unit value-র candle | Admin হাতে বদলাতে পারে | F8 |
| Unit value-র সূত্র | Admin ঠিক করে, প্রতিটা product-এর জন্য | F8b |
| বেশি payout | আগেই আটকানো হয় (payout শুধু lock হওয়া data দিয়ে)। পরে ধরা পড়লে শুধু Available থেকে যতটুকু আছে ততটুকু কাটা হয়, কোনো বাকি থাকে না; না-কাটা অংশ platform বহন করে | F8a |
| Investor-এর কাজ | Investor যা যা করতে পারে, admin-ও তাই করতে পারে | নিয়ম ২, F15a |
| Act-as-এর উপায় | Investor app-টাই investor-এর চোখে খোলে | F15a |
| Act-as-এ investor-কে জানানো | কোনো কাজেই জানানো হয় না | F15a |
| Balance edit | Admin করতে পারে; কারণ শুধু admin দেখে | F15 |
| Withdrawal | প্রতিটা withdrawal-এ admin-এর অনুমোদন লাগে | F13 |
| ভুল network-এ deposit | উদ্ধার করা হয় না | F12 |
| Transaction fee | Payout-এ লাভের উপর 2.5% | F16 |
| Minimum deposit আর withdrawal | $20, প্রতিটা coin আর network-এ | F16 |
| $20-এর কম deposit | Balance-এ যোগ হয় না, ফেরতও হয় না | F12 |
| বাকি বা দেনা | কখনো থাকে না; investor শুধু Available যতটুকু ততটুকুই তুলতে পারে | F8a |
| Withdrawal-এর network fee | Investor দেয় | F16 |
| Investor-এর invest করা টাকা | Product-এর নামে freeze থাকে, company-কে যায় না | F19 |
| Company টাকা পায় | Platform-এর reserve fund থেকে | F19 |
| Company-র লাভের ভাগ | Admin হাতে লিখে রাখে | F19 |
| Low risk-এর ক্ষতি আর Not recovered | Platform বহন করে, reserve fund থেকে | F19 |
| Admin login-এর জায়গা | যেকোনো জায়গা থেকে, IP-এর সীমা নেই | Section 8 |
| একাধিক company | একজন মানুষ শুধু একটা company-তে | F4 |
| Backend | onrender backend-এ admin আর company-র সব API বানানো চলছে | Progress |
| Plan-এর জায়গা | আপাতত investor repo-র `docs/admin/` | এই file |

### খোলা প্রশ্ন

এখন কোনো খোলা প্রশ্ন নেই। Backend docs লেখা বা বানানোর সময় নতুন প্রশ্ন এলে এখানে যোগ হবে।
