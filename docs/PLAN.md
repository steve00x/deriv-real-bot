# TAPA: agreed plan

## Order of work
1. **Accounts, location and database**: phone number and SMS code, a separate role for each kind of user. **Built.**
2. **Shop**: products, sellers, admin, M-Pesa
3. **Deliveries**: riders, seals, codes, payouts
4. **Influencers and agents**
5. **Rides, chats and bars**

## Rules
**Roles.** Shopper and passenger, seller, rider, bar manager and staff, distributor, influencer, admin staff. The server checks
the role on every request. Admin staff see only their own desk, and the audit log keeps their name.

**Location.** Asked at sign-up: GPS or typed area, plus a landmark. Later logins only confirm it. People can save several
addresses. Riders share live location only while online. Admin sees counts by area, and an exact address only for an
order, ride, SOS or dispute. We ask permission and say why.

**Shop.** Sellers keep the stock and pack it. TAPA controls the order, delivery and money. Admin edits every price and
whether each product is paid before delivery, on delivery, or either. Products have several photos, sizes and colours.
The server works out every price.

**Delivery.** The shop seals the bag with a numbered tag, the rider checks it, and the buyer checks the goods, pays if
needed, then gives a code. The code confirms delivery and releases the money.

**Ratings.** Only for delivered orders: product, seller and rider.

**Bars.** Separate login. Full drinks list with prices, one order for everything, low-stock taps, usual order, busy-night
reminders, and a location with gate photo and backup receiver. Shoppers never see liquor. Screens show no licence
papers, but the licence is checked privately before a bar can buy alcohol.

**Chats.** EchoStake messaging moved over, with its three known bugs fixed, plus trip and order chats that close by
themselves. Users are told that chats are moderated. The privacy policy must say staff can review messages.

**Influencers and agents**
- They create a profile, and admin approves it.
- They share a product link, or tap "My client needs this" with the item, size, colour and area.
- TAPA finds the nearest shop with that item. The buyer confirms and gives their own address. Admin approves, the shop
  packs, and a TAPA rider delivers.
- Commission is paid when the buyer confirms receipt with the delivery code.
- If the item is returned later, that commission comes off their next earnings.
- The last link used within 7 days gets the sale. No commission on their own orders or on alcohol.
- They never see the buyer's phone number or address.

## Still to decide
- Who pays the influencer commission. Working assumption: the shop, within limits set by admin.
- TAPA's real share from sellers, riders and bars. The prototype's 10%, 12% and 5% are samples.
- First launch area. Suggested: Kilimani, Shop first.
- Website that works like an app first (suggested), or a phone app.
- Kiswahili is left out for now, as are bar branches, promo codes and loyalty points.

## Outside the code
M-Pesa Daraja approval, an SMS provider, and Kenyan legal advice on holding customers' money, data protection, rider
insurance, alcohol delivery and tax.
