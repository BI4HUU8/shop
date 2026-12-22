/* Згенеровано адмінкою AstroCastom: тема, меню, кошик. */
(function siteRuntime() {
	const $$ = (s, r = document) => [...r.querySelectorAll(s)];
	const root = document.documentElement;
	const THEME = "site-theme", KEY = "site-cart";

	const applyTheme = (t) => {
		root.classList.remove("light", "dark");
		if (t === "light" || t === "dark") root.classList.add(t);
		$$("[data-theme-set]").forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.themeSet === (t || "system"))));
	};
	let saved = null;
	try { saved = localStorage.getItem(THEME); } catch (e) {}
	applyTheme(saved || "system");
	$$("[data-theme-set]").forEach((b) => b.addEventListener("click", () => {
		const t = b.dataset.themeSet;
		try { t === "system" ? localStorage.removeItem(THEME) : localStorage.setItem(THEME, t); } catch (e) {}
		applyTheme(t);
	}));

	const menuBtn = document.querySelector(".nav__menu-btn"), panel = document.getElementById("nav-panel");
	if (menuBtn && panel) {
		const set = (open) => { menuBtn.setAttribute("aria-expanded", String(open)); panel.hidden = !open; };
		menuBtn.addEventListener("click", () => set(menuBtn.getAttribute("aria-expanded") !== "true"));
		document.addEventListener("keydown", (e) => e.key === "Escape" && set(false));
		panel.addEventListener("click", (e) => e.target.closest("a") && set(false));
	}

	const SYM = { UAH: "₴", USD: "$", EUR: "€", PLN: "zł" };
	const money = (minor, cur) => (SYM[cur] || cur + " ") + (minor / 100).toLocaleString("uk-UA", { maximumFractionDigits: 2 });
	const load = () => { try { return JSON.parse(localStorage.getItem(KEY) || "[]").filter((x) => x && x.slug && x.qty > 0); } catch (e) { return []; } };
	const save = (c) => { try { localStorage.setItem(KEY, JSON.stringify(c)); } catch (e) {} update(); };
	const cart = document.querySelector("[data-cart]");

	function renderCart() {
		if (!cart) return;
		const c = load(), L = cart.dataset;
		cart.querySelector("[data-cart-empty]").hidden = c.length > 0 || !cart.querySelector("[data-cart-done]").hidden;
		cart.querySelector("[data-cart-full]").hidden = !c.length;
		cart.querySelector("[data-cart-lines]").replaceChildren(...c.map((x, i) => {
			const row = document.createElement("div");
			row.className = "shop-cart__line";
			row.dataset.i = i;
			row.innerHTML = '<div><a class="shop-cart__title"></a><div class="shop-cart__unit-price"></div></div><div class="shop-cart__quantity"><button type="button" data-q="-1" aria-label="Менше">−</button><span class="shop-cart__quantity-value"></span><button type="button" data-q="1" aria-label="Більше">+</button></div><b class="shop-cart__line-total"></b><button type="button" class="shop-cart__remove"></button>';
			const a = row.querySelector("a");
			a.textContent = x.title;
			if (x.url) a.href = x.url;
			row.querySelector(".shop-cart__unit-price").textContent = money(x.price, x.currency) + " " + (L.each || "");
			row.querySelector(".shop-cart__quantity-value").textContent = x.qty;
			row.querySelector('[data-q="-1"]').disabled = x.qty <= 1;
			row.querySelector(".shop-cart__line-total").textContent = money(x.price * x.qty, x.currency);
			row.querySelector(".shop-cart__remove").textContent = L.remove || "×";
			return row;
		}));
		const sum = {};
		c.forEach((x) => (sum[x.currency] = (sum[x.currency] || 0) + x.price * x.qty));
		cart.querySelector("[data-cart-total]").textContent = Object.entries(sum).map(([cur, v]) => money(v, cur)).join(" + ");
	}
	function update() {
		const n = load().reduce((s, x) => s + x.qty, 0);
		$$("[data-cart-count]").forEach((el) => { el.textContent = n; el.hidden = !n; });
		renderCart();
	}

	document.addEventListener("click", (e) => {
		const b = e.target.closest("[data-add-to-cart]");
		if (b) {
			const d = b.dataset, c = load();
			const it = c.find((x) => x.slug === d.productSlug);
			if (it) it.qty++;
			else {
				const card = b.closest("article");
				c.push({ slug: d.productSlug, id: d.productId, crmId: d.productCrmId || "", sku: d.productSku || "", title: d.productTitle, price: +d.productPriceMinor || 0, currency: d.productCurrency || "UAH", qty: 1, url: card ? (card.querySelector("a[href]") || {}).href : location.href });
			}
			save(c);
			b.dataset.label = b.dataset.label || b.textContent;
			b.textContent = "✓ У кошику";
			clearTimeout(b._t);
			b._t = setTimeout(() => (b.textContent = b.dataset.label), 1600);
			return;
		}
		const zoom = e.target.closest("[data-gallery-zoom]");
		if (zoom) {
			e.preventDefault();
			const box = zoom.closest(".product-detail") || document;
			const ths = $$("[data-gallery-thumb]", box);
			const list = ths.length
				? ths.map((t) => ({ src: t.dataset.full, alt: (t.querySelector("img") || {}).alt || "" }))
				: [{ src: zoom.getAttribute("href"), alt: (zoom.querySelector("img") || {}).alt || "" }];
			openLightbox(list, +zoom.dataset.i || 0, zoom);
			return;
		}
		const th = e.target.closest("[data-gallery-thumb]");
		if (th) {
			const box = th.closest(".product-detail"), main = box?.querySelector("[data-gallery-main]"), img = th.querySelector("img");
			if (main && img) {
				main.removeAttribute("srcset");
				main.src = th.dataset.md || img.currentSrc || img.src;
				main.alt = img.alt;
				const z = main.closest("[data-gallery-zoom]");
				if (z) { if (th.dataset.full) z.href = th.dataset.full; z.dataset.i = th.dataset.i || 0; }
				$$("[data-gallery-thumb]", box).forEach((t) => (t === th ? t.setAttribute("aria-current", "true") : t.removeAttribute("aria-current")));
			}
		}
	});

	/* Повноекранний слайдер: великі файли (до 3000 px) вантажаться лише тут, по одному */
	let lb = null, lbList = [], lbI = 0, lbBack = null, lbX = null;
	function lbShow(i) {
		lbI = (i + lbList.length) % lbList.length;
		const it = lbList[lbI], img = lb.querySelector("img");
		lb.classList.add("is-loading");
		img.onload = img.onerror = () => lb.classList.remove("is-loading");
		img.src = it.src;
		img.alt = it.alt;
		lb.querySelector(".lightbox__count").textContent = lbList.length > 1 ? lbI + 1 + " / " + lbList.length : "";
		lb.querySelectorAll(".lightbox__nav").forEach((b) => (b.hidden = lbList.length < 2));
	}
	function lbClose() {
		if (!lb || lb.hidden) return;
		lb.hidden = true;
		lb.querySelector("img").removeAttribute("src");
		root.style.overflow = "";
		if (lbBack) lbBack.focus();
	}
	function openLightbox(list, i, from) {
		if (!lb) {
			lb = document.createElement("div");
			lb.className = "lightbox";
			lb.hidden = true;
			lb.setAttribute("role", "dialog");
			lb.setAttribute("aria-modal", "true");
			lb.setAttribute("aria-label", "Фото товару");
			lb.innerHTML = '<button type="button" class="lightbox__nav lightbox__prev" aria-label="Попереднє фото">‹</button><figure class="lightbox__stage"><img alt=""></figure><button type="button" class="lightbox__nav lightbox__next" aria-label="Наступне фото">›</button><button type="button" class="lightbox__close" aria-label="Закрити">×</button><p class="lightbox__count"></p>';
			document.body.appendChild(lb);
			lb.addEventListener("click", (e) => {
				if (e.target.closest(".lightbox__prev")) lbShow(lbI - 1);
				else if (e.target.closest(".lightbox__next")) lbShow(lbI + 1);
				else if (e.target.closest(".lightbox__close") || e.target === lb || e.target.classList.contains("lightbox__stage")) lbClose();
			});
			lb.addEventListener("touchstart", (e) => (lbX = e.touches[0].clientX), { passive: true });
			lb.addEventListener("touchend", (e) => {
				if (lbX == null || lbList.length < 2) return;
				const dx = e.changedTouches[0].clientX - lbX;
				lbX = null;
				if (Math.abs(dx) > 40) lbShow(lbI + (dx < 0 ? 1 : -1));
			});
			document.addEventListener("keydown", (e) => {
				if (!lb || lb.hidden) return;
				if (e.key === "Escape") lbClose();
				else if (e.key === "ArrowLeft") lbShow(lbI - 1);
				else if (e.key === "ArrowRight") lbShow(lbI + 1);
			});
		}
		lbList = list.filter((x) => x.src);
		if (!lbList.length) return;
		lbBack = from || null;
		lb.hidden = false;
		root.style.overflow = "hidden";
		lbShow(i || 0);
		lb.querySelector(".lightbox__close").focus();
	}

	if (cart) {
		cart.addEventListener("click", (e) => {
			const row = e.target.closest(".shop-cart__line");
			if (!row) return;
			const c = load(), x = c[+row.dataset.i];
			if (!x) return;
			const qb = e.target.closest("[data-q]");
			if (qb) { x.qty = Math.max(1, x.qty + +qb.dataset.q); save(c); }
			else if (e.target.closest(".shop-cart__remove")) { c.splice(+row.dataset.i, 1); save(c); }
		});
		const form = cart.querySelector("[data-cart-form]");
		// Доставка: показуємо лише поля обраного способу (місто, відділення, адреса)
		const dset = form?.querySelector("[data-delivery]");
		const dpick = () => form.querySelector("[name=delivery]:checked");
		const dfields = (r) => (r ? (r.dataset.fields || "").split(",").filter(Boolean) : []);
		const syncDelivery = () => {
			if (!dset) return;
			const r = dpick(), f = dfields(r);
			$$("[data-dfield]", dset).forEach((l) => {
				const on = f.includes(l.dataset.dfield), inp = l.querySelector("input");
				l.hidden = !on;
				inp.required = on && !("optional" in inp.dataset);
			});
			const bl = dset.querySelector("span[data-branch-label]");
			if (bl && r && r.dataset.branchLabel) bl.textContent = r.dataset.branchLabel;
			$$("[data-np-list]", dset).forEach((b) => { b.hidden = true; });
			form.elements.city.autocomplete = npType() ? "off" : "address-level2";
			form.elements.name.placeholder = npType(true) ? "Ім'я та прізвище" : "";
		};
		/* Нова Пошта: підказки міста, відділення й вулиці з довідника (data-np).
		   Довідник не відповідає (np.fail) — поля лишаються звичайними текстовими, замовлення не блокується. */
		const np = { url: cart.dataset.np || "", fail: false, city: null };
		const npType = (any) => { const t = (dpick() || { dataset: {} }).dataset.type || ""; return /^np_/.test(t) && (any || np.url) ? t : ""; };
		const npField = (name, query, onPick) => {
			const box = dset?.querySelector(`[data-np-list="${name}"]`), inp = form?.elements[name];
			if (!box || !inp) return;
			let timer = 0, seq = 0;
			const hide = () => { seq++; clearTimeout(timer); box.hidden = true; };
			const say = (t) => { const p = document.createElement("p"); p.textContent = t; box.replaceChildren(p); box.hidden = false; };
			const run = async () => {
				const path = npType() && query(inp.value.trim()), my = ++seq;
				if (!path) { box.hidden = true; return; }
				if (path.say) return say(path.say);
				try {
					const r = await fetch(np.url + path);
					if (my !== seq) return;
					if (r.status === 429) { box.hidden = true; return; }
					if (!r.ok) throw new Error(r.status);
					const items = (await r.json()).items || [];
					if (my !== seq) return;
					np.fail = false;
					if (!items.length) return say("Нічого не знайдено. Перевірте назву.");
					box.replaceChildren(...items.map((x) => {
						const b = document.createElement("button");
						b.type = "button";
						b.textContent = x.label || x.name;
						b.addEventListener("click", () => { inp.value = x.name; hide(); onPick?.(x); });
						return b;
					}));
					box.scrollTop = 0;
					box.hidden = false;
				} catch (err) { if (my === seq) { np.fail = true; box.hidden = true; } }
			};
			inp.addEventListener("input", () => { if (npType()) onPick?.(null); clearTimeout(timer); timer = setTimeout(run, 300); });
			inp.addEventListener("focus", () => { if (box.hidden) run(); });
			box.parentElement.addEventListener("focusout", (e) => { if (!box.parentElement.contains(e.relatedTarget)) hide(); });
			box.addEventListener("mousedown", (e) => { if (e.target.closest("button")) e.preventDefault(); }); // клік не забирає фокус з поля
			box.parentElement.addEventListener("keydown", (e) => {
				if (box.hidden) return;
				const all = $$("button", box), i = all.indexOf(document.activeElement);
				if (e.key === "Escape") { hide(); }
				else if (e.key === "ArrowDown" && all.length) { e.preventDefault(); all[Math.min(i + 1, all.length - 1)].focus(); }
				else if (e.key === "ArrowUp" && i >= 0) { e.preventDefault(); (i ? all[i - 1] : inp).focus(); }
				else if (e.key === "Enter" && e.target === inp && all.length) { e.preventDefault(); all[0].click(); }
			});
		};
		const npNeedCity = { say: "Спочатку оберіть місто зі списку." };
		npField("city", (q) => (q.length < 2 || np.city ? "" : "/cities?q=" + encodeURIComponent(q)), (x) => {
			np.city = x;
			["branch", "street"].forEach((k) => { form.elements[k].value = ""; });
		});
		npField("branch", (q) => (np.city ? "/warehouses?city=" + np.city.ref + "&kind=" + (npType() === "np_postomat" ? "postomat" : "branch") + "&q=" + encodeURIComponent(q) : np.fail ? "" : npNeedCity));
		npField("street", (q) => (!np.city ? (np.fail ? "" : npNeedCity) : q.length < 2 ? "" : "/streets?city=" + np.city.ref + "&q=" + encodeURIComponent(q)));
		dset?.addEventListener("change", (e) => {
			if (e.target.name !== "delivery") return;
			form.elements.branch.value = ""; // відділення й поштомат — різні списки
			syncDelivery();
		});
		syncDelivery();
		form?.addEventListener("submit", async (e) => {
			e.preventDefault();
			const L = cart.dataset, st = cart.querySelector("[data-cart-status]"), btn = form.querySelector("[type=submit]");
			const fd = new FormData(form), c = load();
			if (fd.get("website") || !c.length) return;
			if (!L.api) { st.textContent = L.error; return; }
			btn.disabled = true;
			st.textContent = "…";
			const phone = String(fd.get("phone") || "").trim();
			if (phone.replace(/\D/g, "").length < 10) { st.textContent = L.phoneError || "Вкажіть телефон (мінімум 10 цифр)."; btn.disabled = false; return; }
			const email = String(fd.get("email") || "").trim();
			const payload = { name: fd.get("name"), phone }, notes = [], sep = L.orderFields !== "0";
			if (email) payload.email = email;
			const dr = dpick(), pr = form.querySelector("[name=payment]:checked");
			const stop = (msg, field) => { st.textContent = msg; btn.disabled = false; form.elements[field].focus(); };
			if (npType(true) && String(fd.get("name") || "").trim().split(/\s+/).length < 2) return stop("Для Нової Пошти вкажіть ім'я та прізвище отримувача.", "name");
			if (npType() && !np.fail && !np.city) return stop("Оберіть місто зі списку Нової Пошти.", "city");
			if (dr) {
				const d = { method: dr.dataset.label, type: dr.dataset.type };
				dfields(dr).forEach((k) => { const v = String(fd.get(k) || "").trim(); if (v) d[k] = v; });
				if (npType() && np.city) Object.assign(d, { region: np.city.region || "", cityRef: np.city.ref });
				if (d.street) d.address = [d.street, d.building && "буд. " + d.building, d.flat && "кв. " + d.flat].filter(Boolean).join(", ");
				if (sep) payload.delivery = d;
				// «Відділення №12: …» зі списку вже з назвою, а самому номеру потрібен підпис
				const place = d.branch && (/^\d/.test(d.branch) ? (dr.dataset.branchLabel || "Відділення").replace(/\s*\(.*$/, "") + ": " : "") + d.branch;
				notes.push("Доставка: " + [d.method, d.city, d.region, place, d.address].filter(Boolean).join(", "));
			}
			if (pr) {
				if (sep) payload.payment = { method: pr.dataset.label };
				notes.push("Оплата: " + pr.dataset.label);
			}
			if (notes.length) payload.notes = notes.join("\n");
			payload.source = location.href;
			// Повний JSON замовлення: поля CRM (crmId, quantity, fullSlug) лишаються, решта — для журналу й звірки цін.
			const totals = {};
			c.forEach((x) => (totals[x.currency] = (totals[x.currency] || 0) + x.price * x.qty));
			const uahMinor = (x) => x.price; // без конвертації: ціна й валюта як на сайті
			payload.items = c.map((x) => {
				const u = uahMinor(x), unit = u ?? x.price;
				return {
					crmId: x.crmId || "", quantity: x.qty, fullSlug: "/shop/" + x.slug,
					id: x.id || "", slug: x.slug, sku: x.sku || "", title: x.title, url: x.url || "",
					currency: x.currency, unitPriceMinor: unit, unitPrice: unit / 100,
					lineTotalMinor: unit * x.qty, lineTotal: unit * x.qty / 100,
					siteCurrency: x.currency, sitePriceMinor: x.price,
				};
			});
			payload.orderId = (crypto.randomUUID ? crypto.randomUUID() : Date.now() + "-" + Math.random().toString(16).slice(2));
			payload.createdAt = new Date().toISOString();
			payload.locale = document.documentElement.lang || "";
			payload.itemsCount = c.reduce((n, x) => n + x.qty, 0);
			payload.totals = Object.entries(totals).map(([currency, minor]) => ({ currency, totalMinor: minor, total: minor / 100 }));
			payload.userAgent = navigator.userAgent;
			const ts = form.querySelector(".cf-turnstile");
			if (ts) {
				payload.turnstileToken = String(fd.get("cf-turnstile-response") || "");
				if (!payload.turnstileToken) { st.textContent = L.captcha || "Зачекайте перевірку «я не робот» і надішліть ще раз."; btn.disabled = false; return; }
			}
			try {
				const r = await fetch(L.api, {
					method: "POST",
					headers: { "Content-Type": "application/json" },
					body: JSON.stringify(payload),
				});
				const j = await r.json().catch(() => ({}));
				// Відмова з поясненням (бракує товару, його немає в каталозі, забагато запитів) — показуємо причину від сервера
				if (r.status >= 400 && r.status < 500 && j.error) { st.textContent = j.error; return; }
				if (r.status === 409) { st.textContent = L.priceChanged; return; }
				if (!r.ok) throw new Error(r.status);
				const ref = j.reference || j.orderNumber || j.number || j.id || "";
				const done = cart.querySelector("[data-cart-done]");
				done.textContent = L.success + (ref ? " " + L.ref + " " + ref : "");
				done.hidden = false;
				// Вибір месенджера після покупки: Telegram/Instagram відкривають чат (сам привʼязується до замовлення), Viber без url лише запамʼятовується в CRM
				cart.querySelector("[data-cart-chat]")?.remove();
				const links = (j.chat && Array.isArray(j.chat.links) ? j.chat.links : []).filter((l) => (l.url ? /^(https:\/\/|viber:)/.test(String(l.url)) : j.chat.choose));
				const choose = (l) => fetch(j.chat.choose, {
					method: "POST", keepalive: true, headers: { "Content-Type": "application/json" },
					body: JSON.stringify({ token: j.chat.token, messenger: l.channel }),
				}).then((x) => { if (!x.ok) throw new Error(x.status); });
				if (links.length) {
					const box = document.createElement("div"), p = document.createElement("p"), row = document.createElement("div"), note = document.createElement("p");
					note.setAttribute("role", "status");
					box.className = "shop-cart__chat stack";
					box.setAttribute("data-cart-chat", "");
					p.textContent = j.chat.text || "";
					row.className = "row";
					links.forEach((l) => {
						const a = document.createElement(l.url ? "a" : "button");
						a.className = "btn btn--lg shop-cart__chat-" + String(l.channel || "").replace(/\W/g, "");
						if (l.url) {
							a.href = l.url;
							if (/^https:/.test(l.url)) { a.target = "_blank"; a.rel = "noopener"; }
							if (j.chat.choose) a.addEventListener("click", () => { note.textContent = ""; choose(l).catch(() => {}); });
						} else {
							a.type = "button";
							a.addEventListener("click", () => {
								a.disabled = true;
								note.textContent = "";
								choose(l).then(() => { note.textContent = l.done || "Дякуємо!"; }, () => { note.textContent = "Не вдалося зберегти вибір. Спробуйте ще раз."; })
									.finally(() => { a.disabled = false; });
							});
						}
						a.textContent = l.label || l.channel;
						row.appendChild(a);
					});
					box.append(p, row, note);
					done.after(box);
				}
				form.reset();
				np.city = null;
				syncDelivery();
				st.textContent = "";
				save([]);
			} catch (err) {
				st.textContent = L.error;
			} finally {
				btn.disabled = false;
				// токен Turnstile одноразовий — для наступної відправки потрібен новий
				if (ts && window.turnstile) try { window.turnstile.reset(ts); } catch (e) {}
			}
		});
	}

	addEventListener("message", (e) => {
		if (e.data && e.data.type === "site:html-block")
			$$("iframe[data-html-block]").forEach((f) => f.contentWindow === e.source && (f.style.height = Math.ceil(e.data.height) + "px"));
	});
	update();
})();
