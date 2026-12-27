var __module = (() => {
  var __defProp = Object.defineProperty;
  var __getOwnPropDesc = Object.getOwnPropertyDescriptor;
  var __getOwnPropNames = Object.getOwnPropertyNames;
  var __hasOwnProp = Object.prototype.hasOwnProperty;
  var __export = (target, all) => {
    for (var name in all)
      __defProp(target, name, { get: all[name], enumerable: true });
  };
  var __copyProps = (to, from, except, desc) => {
    if (from && typeof from === "object" || typeof from === "function") {
      for (let key of __getOwnPropNames(from))
        if (!__hasOwnProp.call(to, key) && key !== except)
          __defProp(to, key, { get: () => from[key], enumerable: !(desc = __getOwnPropDesc(from, key)) || desc.enumerable });
    }
    return to;
  };
  var __toCommonJS = (mod) => __copyProps(__defProp({}, "__esModule", { value: true }), mod);

  // src/module.ts
  var module_exports = {};
  __export(module_exports, {
    catalog: () => catalog,
    identify: () => identify,
    invoke: () => invoke,
    message: () => message,
    refresh: () => refresh,
    report: () => report6
  });

  // node_modules/haku-sdk/lib/chunk-M73TU4LD.js
  var sandboxUnavailableModules = [
    "assert",
    "async_hooks",
    "buffer",
    "child_process",
    "cluster",
    "crypto",
    "dgram",
    "diagnostics_channel",
    "dns",
    "domain",
    "events",
    "fs",
    "fs/promises",
    "http",
    "http2",
    "https",
    "inspector",
    "module",
    "net",
    "os",
    "path",
    "perf_hooks",
    "process",
    "querystring",
    "readline",
    "repl",
    "stream",
    "string_decoder",
    "sys",
    "timers",
    "tls",
    "trace_events",
    "tty",
    "url",
    "util",
    "v8",
    "vm",
    "wasi",
    "worker_threads",
    "zlib"
  ];
  var builtins = new RegExp(`^(node:.*|${sandboxUnavailableModules.map((name) => name.replace("/", "\\/")).join("|")})(\\/.*)?$`);
  function defineRuntimeModule(module) {
    return module;
  }

  // node_modules/haku-sdk/lib/extension.js
  function defineCapability(definition) {
    return definition;
  }

  // src/capabilities.ts
  var longest = { name: 96, line: 64, picture: 160 };
  var count = { type: "integer", minimum: 0 };
  var flag = { type: "boolean" };
  var seconds = { type: "number", nullable: true };
  var words = (maxLength) => ({ type: "string", maxLength });
  var maybe = (maxLength) => ({ type: "string", maxLength, nullable: true });
  var picture = { type: "string", maxLength: longest.picture, format: "picture", nullable: true };
  var object = (properties) => ({ type: "object", required: Object.keys(properties), properties });
  var list = (maxItems, items) => ({ type: "array", maxItems, items });
  var how = { type: "string", maxLength: 8, enum: ["now", "next", "add"] };
  var four = (place) => ({ row: words(8), ...place(1), ...place(2), ...place(3), ...place(4) });
  var byId = { args: object({ id: words(40) }) };
  var switchable = (place) => ({ [`id${place}`]: maybe(128), [`name${place}`]: maybe(80), [`member${place}`]: { type: "boolean", nullable: true }, [`fixed${place}`]: { type: "boolean", nullable: true } });
  var most = { songs: 40, speakers: 24, rooms: 12, covers: 28, artists: 10, days: 7, pageSongs: 30, pageSpeakers: 12 };
  var queue = defineCapability({
    name: "satorusaka.music-assistant.queue.v1",
    report: object({
      note: words(80),
      playing: flag,
      liked: { type: "boolean", nullable: true },
      until: maybe(32),
      left: seconds,
      following: count,
      next: { ...object({ title: words(longest.name), artist: words(longest.line), picture }), nullable: true },
      items: list(most.songs, object({ id: words(40), title: words(longest.name), artist: words(longest.line), picture, length: words(12), now: flag, fixed: flag }))
    }),
    actions: { play: byId, remove: byId, like: { args: object({ on: flag }) } }
  });
  var group = defineCapability({
    name: "satorusaka.music-assistant.group.v1",
    report: object({
      note: words(80),
      volume: { type: "integer", minimum: 0, maximum: 100, nullable: true },
      together: count,
      speakers: list(most.speakers, object({ id: words(128), name: words(80), detail: words(200), member: flag, fixed: flag, volume: { type: "integer", minimum: 0, maximum: 100, nullable: true } })),
      rows: list(most.speakers / 4, object(four(switchable)))
    }),
    actions: {
      add: { args: object({ id: words(128) }) },
      remove: { args: object({ id: words(128) }) },
      nudge: { args: object({ id: words(128), by: { type: "integer", minimum: -20, maximum: 20 } }) },
      setVolume: { args: object({ volume: { type: "integer", minimum: 0, maximum: 100 } }) }
    }
  });
  var elsewhere = defineCapability({
    name: "satorusaka.music-assistant.elsewhere.v1",
    report: object({ note: words(80), cover: picture, items: list(most.rooms, object({ id: words(128), room: words(80), title: words(longest.name), artist: words(longest.line), picture, playing: flag })) }),
    actions: { bring: { args: object({ id: words(128) }) } }
  });
  var cover = (place) => ({ [`id${place}`]: maybe(16), [`title${place}`]: maybe(longest.line), [`line${place}`]: maybe(longest.line), [`picture${place}`]: picture });
  var library = defineCapability({
    name: "satorusaka.music-assistant.library.v1",
    report: object({
      title: words(32),
      note: words(80),
      cover: picture,
      items: list(most.covers, object({ id: words(16), title: words(longest.line), line: words(longest.line), picture, how })),
      rows: list(most.covers / 4, object({ ...four(cover), how }))
    }),
    actions: { play: { args: object({ id: words(16), how }) } }
  });
  var listening = defineCapability({
    name: "satorusaka.music-assistant.listening.v1",
    report: object({
      note: words(80),
      hours: count,
      minutes: count,
      songs: count,
      days: list(most.days, object({ at: words(32), songs: count, share: { type: "number" }, today: flag })),
      artists: list(most.artists, object({ id: words(16), name: words(longest.line), picture, time: words(24), share: { type: "number" } }))
    }),
    actions: {}
  });
  var page = defineCapability({
    name: "satorusaka.music-assistant.page.v1",
    report: object({
      note: words(80),
      state: { type: "string", maxLength: 16, enum: ["playing", "paused", "idle"] },
      title: maybe(longest.name),
      artist: maybe(longest.line),
      album: maybe(longest.name),
      artwork: picture,
      duration: seconds,
      position: seconds,
      positionAt: maybe(32),
      shuffle: { type: "boolean", nullable: true },
      seek: flag,
      volume: { type: "integer", minimum: 0, maximum: 100, nullable: true },
      liked: { type: "boolean", nullable: true },
      until: maybe(32),
      left: seconds,
      items: list(most.pageSongs, object({ id: words(40), title: words(longest.name), artist: words(longest.line), picture, length: words(12), fixed: flag })),
      speakers: list(most.pageSpeakers / 4, object(four(switchable)))
    }),
    actions: {
      play: { args: object({}) },
      pause: { args: object({}) },
      next: { args: object({}) },
      previous: { args: object({}) },
      seek: { args: object({ position: { type: "number", minimum: 0, maximum: 604800 } }) },
      setShuffle: { args: object({ shuffle: flag }) },
      setVolume: { args: object({ volume: { type: "integer", minimum: 0, maximum: 100 } }) },
      like: { args: object({ on: flag }) },
      jump: byId,
      remove: byId,
      add: { args: object({ id: words(128) }) },
      leave: { args: object({ id: words(128) }) }
    }
  });

  // src/api.ts
  var base = (ctx) => (ctx.settings.address.includes("://") ? ctx.settings.address : `http://${ctx.settings.address}`).replace(/\/+$/, "");
  var oldest = [2, 11];
  function supported(version2) {
    const [major = 0, minor = 0] = version2.split(".").map((part2) => Number.parseInt(part2, 10) || 0);
    if (major + minor && (major < oldest[0] || major === oldest[0] && minor < oldest[1])) throw new Error(`Music Assistant ${version2} is too old. Haku needs ${oldest.join(".")} or newer.`);
    return version2;
  }
  async function version(ctx) {
    const response = await ctx.fetch(`${base(ctx)}/info`);
    const info = response.ok ? await response.json().catch(() => null) : null;
    return typeof info?.server_version === "string" ? supported(info.server_version) : null;
  }
  async function call(ctx, command, args = {}) {
    const response = await ctx.fetch(`${base(ctx)}/api`, { method: "POST", headers: { "Content-Type": "application/json", Authorization: `Bearer ${ctx.secret("token")}` }, body: JSON.stringify({ message_id: command, command, args }) });
    if (response.ok) return response.json();
    if (response.status === 401) throw ctx.keyRejected("Music Assistant refused the token, which may have expired. Make a new one in Music Assistant.");
    if (response.status === 503) throw new Error("Finish setting up Music Assistant first.");
    if (response.status === 404) throw new Error("There\u2019s no Music Assistant at this address.");
    const { details } = await response.json().catch(() => ({ details: void 0 }));
    throw new Error(`Music Assistant answered ${response.status} to ${command}${typeof details === "string" && details ? `: ${details.slice(0, 160)}` : "."}`);
  }
  var short = (words3, most2 = longest.name) => {
    const said = (words3 ?? "").trim();
    return said.length > most2 ? `${said.slice(0, most2 - 1).trimEnd()}\u2026` : said;
  };
  function picture2(ctx, image, size = 256) {
    const url = image?.proxy_id && /^[\da-f]{64}$/.test(image.proxy_id) ? `${base(ctx)}/imageproxy/${image.proxy_id}?size=${size}&fmt=jpg` : null;
    return url && url.length <= longest.picture ? url : null;
  }
  var pictured = (ctx, url) => picture2(ctx, { proxy_id: /\/imageproxy\/([\da-f]{64})(?:[?/]|$)/.exec(url ?? "")?.[1] }, 512);
  var cover2 = (item) => item && (item.image ?? item.metadata?.images?.find((image) => image?.type === "thumb") ?? (item.album ? cover2(item.album) : null));
  var artists = (item) => (item?.artists ?? []).map(({ name }) => name).filter(Boolean).join(", ");
  var inFours = (items, ...parts2) => Array.from({ length: Math.ceil(items.length / 4) }, (_, row) => ({
    row: String(row),
    ...Object.fromEntries([0, 1, 2, 3].flatMap((place) => parts2.map((part2) => [part2 + (place + 1), items[row * 4 + place]?.[part2] ?? null])))
  }));

  // src/figures.ts
  var hour = 36e5;
  var odd = { "-9.5": "Pacific/Marquesas", "-3.5": "America/St_Johns", "-2.5": "America/St_Johns", "3.5": "Asia/Tehran", "4.5": "Asia/Kabul", "5.5": "Asia/Kolkata", "5.75": "Asia/Kathmandu", "6.5": "Asia/Yangon", "8.75": "Australia/Eucla", "9.5": "Australia/Darwin", "10.5": "Australia/Adelaide", "12.75": "Pacific/Chatham", "13.75": "Pacific/Chatham" };
  function zone(ctx) {
    const today = ctx.time.date(ctx.now()), ahead = (Date.parse(`${today}T00:00:00Z`) - Date.parse(ctx.time.midnight(today))) / hour;
    return odd[ahead] ?? (ahead === 0 ? "UTC" : `Etc/GMT${ahead > 0 ? "-" : "+"}${Math.abs(Math.round(ahead))}`);
  }
  function average(played2, tracks) {
    const lengths = new Map(tracks.map(({ uri, duration }) => [uri, duration ?? 0]));
    const known = played2.filter(({ item }) => lengths.get(item.uri));
    const plays = known.reduce((total, { play_count }) => total + play_count, 0);
    return plays ? known.reduce((total, { item, play_count }) => total + play_count * lengths.get(item.uri), 0) / plays : 0;
  }
  var span = (minutes) => [minutes >= 60 ? `${Math.floor(minutes / 60)} h` : "", minutes % 60 || minutes < 60 ? `${minutes % 60} min` : ""].filter(Boolean).join(" ");
  var share = (part2, whole2) => whole2 ? Math.round(part2 / whole2 * 1e3) / 10 : 0;
  async function read(ctx) {
    const week = { period: "week", timezone: zone(ctx) };
    const [counted, artists2, played2] = await Promise.all([
      call(ctx, "statistics/plays_over_time", { ...week, granularity: "day" }),
      call(ctx, "statistics/listening_time", { ...week, group_by: "artist", limit: most.artists }),
      call(ctx, "statistics/top_items", { ...week, media_type: "track", limit: 500 })
    ]);
    const days = counted.slice(-most.days), songs2 = days.reduce((total, { value }) => total + value, 0), busiest = Math.max(0, ...days.map(({ value }) => value));
    const tracks = songs2 ? await call(ctx, "music/tracks/library_items", { limit: Math.min(500, played2.length + 50), order_by: "last_played_desc" }) : [];
    const minutes = Math.floor(songs2 * average(played2, tracks) / 60), today = ctx.time.date(ctx.now()), top = artists2[0]?.minutes ?? 0;
    return {
      note: songs2 ? "" : "Nothing played this week",
      hours: Math.floor(minutes / 60),
      minutes: minutes % 60,
      songs: songs2,
      days: songs2 ? days.map(({ timestamp, value }) => ({ at: ctx.time.midnight(timestamp.slice(0, 10)), songs: value, share: share(value, busiest), today: timestamp.slice(0, 10) === today })) : [],
      artists: songs2 ? artists2.map(({ name, minutes: minutes2, item }, index) => ({ id: String(index), name: short(name, longest.line), picture: picture2(ctx, cover2(item), 160), time: span(Math.round(minutes2)), share: share(minutes2, top) })) : []
    };
  }
  var kept;
  function report(ctx) {
    if (kept && ctx.now() - kept.at < 10 * 6e4) return kept.report;
    const now = { at: ctx.now(), report: read(ctx) };
    kept = now;
    now.report.catch(() => {
      if (kept === now) kept = void 0;
    });
    return now.report;
  }

  // src/house.ts
  var players = /* @__PURE__ */ new Map();
  var queues = /* @__PURE__ */ new Map();
  var songs = /* @__PURE__ */ new Map();
  var hearts = /* @__PURE__ */ new Map();
  var liked = (item) => hearts.get(item.uri)?.liked ?? item.favorite === true;
  var socket = "events";
  var opened = false;
  var current = false;
  var user;
  var shown = (player) => player.enabled && !player.hide_in_ui && !player.private && !player.needs_setup;
  var lead = (player) => players.get(player.active_group ?? player.synced_to ?? "") ?? player;
  function playing(player) {
    const first = lead(player), source = first.active_source;
    if (source && source !== first.player_id && !queues.has(source)) return null;
    return queues.get(source ?? "") ?? queues.get(first.player_id) ?? null;
  }
  var upcoming = (queue2) => songs.get(queue2.queue_id)?.items ?? [];
  async function read2(ctx) {
    const [everyone, all] = await Promise.all([call(ctx, "players/all"), call(ctx, "player_queues/all")]);
    players.clear();
    queues.clear();
    songs.clear();
    hearts.clear();
    for (const player of everyone) players.set(player.player_id, player);
    for (const queue2 of all) queues.set(queue2.queue_id, queue2);
    current = true;
    await catchUp(ctx);
  }
  var upToDate = (ctx) => current ? catchUp(ctx) : read2(ctx);
  async function catchUp(ctx) {
    for (const { queue_id, items } of queues.values()) if (!items) songs.delete(queue_id);
    const wanted = [...queues.values()].filter(({ queue_id, items, current_index }) => {
      const known = songs.get(queue_id);
      return items > 0 && (!known || known.stale || known.from !== (current_index ?? 0));
    });
    while (wanted.length) await Promise.all(wanted.splice(0, 4).map(async ({ queue_id, current_index }) => {
      const from = current_index ?? 0;
      songs.set(queue_id, { from, items: await call(ctx, "player_queues/items", { queue_id, limit: most.songs, offset: from }), stale: false });
    }));
    await look(ctx);
  }
  async function look(ctx) {
    const on = new Map([...queues.values()].flatMap(({ items, current_item }) => {
      const item = items ? current_item?.media_item : null;
      return item?.media_type === "track" ? [[item.uri, item]] : [];
    }));
    for (const uri of hearts.keys()) if (!on.has(uri)) hearts.delete(uri);
    const wanted = [...on.values()].filter(({ uri, item_id, provider }) => !hearts.has(uri) && item_id && provider);
    while (wanted.length) await Promise.all(wanted.splice(0, 4).map(async ({ uri, item_id, provider }) => {
      const found = await call(ctx, "music/get_library_item", { media_type: "track", item_id, provider_instance_id_or_domain: provider }).catch(() => void 0);
      if (found !== void 0) hearts.set(uri, { liked: found?.favorite === true, library: found?.uri ?? (provider === "library" ? uri : null) });
    }));
  }
  async function connect(ctx) {
    if (opened) return;
    await ctx.connections.open(socket, `${base(ctx).replace(/^http/, "ws")}/ws`, { skipLarge: true });
    opened = true;
  }
  async function hear(ctx, events) {
    const change = { listed: false, changed: false, played: false };
    let reread = false;
    for (const event of events) {
      if (event.type === "closed") current = false;
      if (event.type === "dropped" || event.type === "skipped") {
        current = false;
        reread = true;
      }
      if (event.type !== "message") continue;
      const said = JSON.parse(String(event.data));
      if (said.server_version) {
        supported(said.server_version);
        await ctx.connections.send(socket, JSON.stringify({ message_id: "auth", command: "auth", args: { token: ctx.secret("token") } }));
      } else if (said.message_id === "auth") {
        if (!said.result) throw ctx.keyRejected("Music Assistant refused the token, which may have expired. Make a new one in Music Assistant.");
        user = said.result.user?.user_id;
        reread = true;
      } else if (said.event) take(said.event, said.object_id ?? "", said.data, change, ctx.now());
    }
    if (reread) {
      const before = list2();
      await read2(ctx);
      change.changed = true;
      change.listed ||= list2() !== before;
    } else if (change.changed && current) await catchUp(ctx);
    return change;
  }
  var list2 = () => JSON.stringify([...players.values()].filter(shown).map(({ player_id, name, type }) => [player_id, name, type]).sort());
  function take(event, id2, data, change, now) {
    switch (event) {
      case "player_added":
      case "player_updated": {
        if (!data) return;
        const before = players.get(id2);
        players.set(id2, data);
        change.changed = true;
        change.listed ||= before ? shown(before) !== shown(data) || shown(data) && (before.name !== data.name || before.type !== data.type) : shown(data);
        return;
      }
      case "player_removed": {
        const gone = players.get(id2);
        change.listed ||= !!gone && shown(gone);
        players.delete(id2);
        queues.delete(id2);
        songs.delete(id2);
        change.changed = true;
        return;
      }
      case "queue_added":
      case "queue_updated":
        if (data) {
          queues.set(id2, data);
          change.changed = true;
        }
        return;
      case "queue_items_updated": {
        const known = songs.get(id2);
        if (data?.queue_id) queues.set(id2, data);
        if (known) known.stale = true;
        change.changed = true;
        return;
      }
      case "queue_time_updated": {
        const queue2 = queues.get(id2);
        if (queue2 && typeof data === "number") {
          queues.set(id2, { ...queue2, elapsed_time: data, elapsed_time_last_updated: now / 1e3 });
          change.changed = true;
        }
        return;
      }
      case "favorite_updated": {
        if (!data || data.user_id && user && data.user_id !== user) return;
        for (const [uri, heart] of hearts) {
          if (heart.library === data.uri) heart.liked = data.favorite === true;
          else if (!heart.library) hearts.delete(uri);
        }
        change.changed = true;
        return;
      }
      case "media_item_played":
      case "playlog_updated":
        change.played = true;
    }
  }

  // src/queue.ts
  var words2 = (ctx, { name, image, media_item: item }) => ({ title: short(item?.name || name), artist: short(artists(item), longest.line), picture: picture2(ctx, image, 160) ?? picture2(ctx, cover2(item), 160) });
  var locked = (queue2) => queue2.current_index === null ? -1 : Math.max(queue2.current_index, queue2.last_locked_index ?? -1);
  var places = (queue2) => upcoming(queue2).map((song, index) => ({ song, now: index === 0 && queue2.current_index !== null, fixed: (queue2.current_index ?? 0) + index <= locked(queue2) }));
  function clock(duration) {
    if (!duration) return "";
    const seconds2 = Math.round(duration), two = (part2) => String(part2).padStart(2, "0"), hours = Math.floor(seconds2 / 3600), minutes = Math.floor(seconds2 / 60) % 60;
    return `${hours ? `${hours}:${two(minutes)}` : minutes}:${two(seconds2 % 60)}`;
  }
  function rest(queue2, songs2) {
    if (!songs2.length || queue2.repeat_mode !== "off" || (queue2.current_index ?? 0) + songs2.length < queue2.items || songs2.some(({ duration }) => !duration)) return null;
    return Math.max(0, Math.round(songs2.reduce((total, { duration }) => total + duration, 0) - queue2.elapsed_time));
  }
  var ends = /* @__PURE__ */ new Map();
  function end(queue2, left) {
    const now = Math.round((queue2.elapsed_time_last_updated + left) * 1e3), before = ends.get(queue2.queue_id);
    if (before === void 0 || Math.abs(before - now) > 3e3) ends.set(queue2.queue_id, now);
    return new Date(ends.get(queue2.queue_id)).toISOString();
  }
  var nothing = { playing: false, liked: null, until: null, left: null, following: 0, next: null, items: [] };
  function report2(ctx, player) {
    if (!player.available) return null;
    const queue2 = playing(player), first = lead(player);
    if (!queue2) return { ...nothing, note: `Playing from ${short(first.source_list?.find(({ id: id2 }) => id2 === first.active_source)?.name ?? "something else", 60)}` };
    const songs2 = upcoming(queue2);
    if (!songs2.length) return { ...nothing, note: "Nothing up next" };
    const left = rest(queue2, songs2), plays = first.playback_state === "playing", item = queue2.current_item?.media_item;
    return {
      note: "",
      playing: plays,
      liked: item && item.media_type === "track" ? liked(item) : null,
      until: plays && left !== null ? end(queue2, left) : null,
      left: plays ? null : left,
      following: Math.max(0, queue2.items - 1 - (queue2.current_index ?? -1)),
      next: songs2[1] ? words2(ctx, songs2[1]) : null,
      items: places(queue2).slice(0, most.songs).map(({ song, now, fixed: fixed2 }) => ({ id: song.queue_item_id, ...words2(ctx, song), length: clock(song.duration), now, fixed: fixed2 }))
    };
  }
  async function control(ctx, player, action, args) {
    const queue2 = playing(player);
    if (!queue2) throw new Error(`${player.name} plays something else than the queue.`);
    const queue_id = queue2.queue_id;
    if (action === "like") {
      const item = queue2.current_item?.media_item;
      if (item?.media_type !== "track") throw new Error("This can\u2019t be a favourite.");
      return call(ctx, "music/favorites/set_item", { item: item.uri, favorite: args.on ? true : null });
    }
    const found = places(queue2).find(({ song }) => song.queue_item_id === args.id);
    if (!found) throw new Error("That song is no longer in the queue.");
    if (action === "play") return found.now && lead(player).playback_state === "playing" ? void 0 : call(ctx, "player_queues/play_index", { queue_id, index: args.id });
    if (found.fixed) throw new Error("That song is already loading.");
    return call(ctx, "player_queues/delete_item", { queue_id, item_id_or_index: args.id });
  }

  // src/rooms.ts
  var active = ({ playback_state }) => playback_state === "playing" || playback_state === "paused";
  var title = (player) => playing(player)?.current_item?.media_item?.name ?? player.current_media?.title ?? "";
  var together = (first) => /* @__PURE__ */ new Set([first.player_id, ...first.group_members]);
  var byName = (one, other) => one.name.localeCompare(other.name);
  function candidates(player) {
    const first = lead(player), members = together(first);
    const others = [.../* @__PURE__ */ new Set([...first.group_members, ...first.can_group_with])].filter((id2) => id2 !== first.player_id).flatMap((id2) => players.get(id2) ?? []).filter((other) => other.available && (shown(other) || members.has(other.player_id)));
    return { first, members, speakers: [first, ...others.sort(byName)].slice(0, most.speakers) };
  }
  var fixed = (first, { player_id }) => player_id === first.player_id || !!first.static_group_members?.includes(player_id);
  var level = (player) => player.volume_control === "none" || player.volume_level === null ? null : Math.round(Math.min(100, Math.max(0, player.volume_level)));
  var grouped = (first) => first.type === "group" || first.group_members.length > 1;
  function group2(_, player) {
    if (!player.available) return null;
    const { first, members, speakers } = candidates(player);
    const volume = grouped(first) ? first.group_volume : level(first);
    const items = speakers.map((speaker2) => ({
      id: speaker2.player_id,
      name: short(speaker2.name, 80),
      member: members.has(speaker2.player_id),
      fixed: fixed(first, speaker2),
      volume: speaker2.type === "group" ? null : level(speaker2),
      detail: speaker2 === first ? active(first) ? short(title(first)) : first.powered === false ? "Off" : "" : members.has(speaker2.player_id) ? "Grouped" : speaker2.powered === false ? "Off" : speaker2.playback_state === "playing" ? short(`Playing ${title(speaker2)}`) : ""
    }));
    return {
      note: items.length > 1 ? "" : short(`${player.name} can\u2019t play together with others`, 80),
      volume: volume === null ? null : Math.round(volume),
      together: items.filter(({ member }) => member).length,
      speakers: items,
      rows: inFours(items, "id", "name", "member", "fixed")
    };
  }
  async function regroup(ctx, player, action, args) {
    const { first, members, speakers } = candidates(player), target_player = first.player_id;
    if (action === "setVolume") return call(ctx, grouped(first) ? "players/cmd/group_volume" : "players/cmd/volume_set", { player_id: target_player, volume_level: args.volume });
    const speaker2 = speakers.find(({ player_id: player_id2 }) => player_id2 === args.id);
    if (!speaker2) throw new Error("That speaker can\u2019t play together with this one.");
    const player_id = speaker2.player_id;
    if (action === "nudge") {
      const before = level(speaker2);
      if (before === null) throw new Error(`Music Assistant can\u2019t set the volume of ${speaker2.name}.`);
      const volume_level = Math.min(100, Math.max(0, before + Number(args.by)));
      players.set(player_id, { ...speaker2, volume_level });
      return call(ctx, "players/cmd/volume_set", { player_id, volume_level });
    }
    if (action === "add") return members.has(player_id) ? void 0 : call(ctx, "players/cmd/set_members", { target_player, player_ids_to_add: [player_id] });
    if (fixed(first, speaker2)) throw new Error(`${speaker2.name} can\u2019t leave this group.`);
    return call(ctx, "players/cmd/set_members", { target_player, player_ids_to_remove: [player_id] });
  }
  var elsewhereOf = (player) => [...players.values()].filter((other) => shown(other) && other.available && lead(other) === other && other !== lead(player) && active(other) && playing(other)?.items);
  function elsewhere2(ctx, player) {
    if (!player.available) return null;
    const others = elsewhereOf(player).sort((one, other) => Number(other.playback_state === "playing") - Number(one.playback_state === "playing") || byName(one, other)).slice(0, most.rooms);
    const items = others.map((other) => {
      const song = playing(other).current_item, item = song?.media_item, extra = together(other).size - 1;
      return {
        id: other.player_id,
        room: short(other.name, 70) + (other.type !== "group" && extra ? ` + ${extra}` : ""),
        playing: other.playback_state === "playing",
        title: short(item?.name || other.current_media?.title || song?.name),
        artist: short(artists(item) || other.current_media?.artist, longest.line),
        picture: picture2(ctx, song?.image, 512) ?? picture2(ctx, cover2(item), 512) ?? pictured(ctx, other.current_media?.image_url)
      };
    });
    return { note: items.length ? "" : "Nothing plays elsewhere", cover: items[0]?.picture ?? null, items };
  }
  async function bring(ctx, player, args) {
    const other = elsewhereOf(player).find(({ player_id }) => player_id === args.id);
    if (!other) throw new Error("Nothing plays there now.");
    const here = lead(player).player_id;
    return call(ctx, "player_queues/transfer", { source_queue_id: playing(other).queue_id, target_queue_id: queues.has(here) ? here : player.player_id, auto_play: true });
  }

  // src/speakers.ts
  var iso = (seconds2) => new Date(Math.round(seconds2 * 1e3)).toISOString();
  var state = (player) => player.playback_state === "playing" || player.playback_state === "paused" ? player.playback_state : "idle";
  var kept2 = /* @__PURE__ */ new Map();
  function position(id2, song, moves, position2, at) {
    const before = kept2.get(id2);
    if (before && before.song === song && Math.abs(before.position + (moves ? at - before.at : 0) - position2) < 2) return before;
    const now = { song, position: position2, at };
    kept2.set(id2, now);
    return now;
  }
  var none = { title: null, artist: null, album: null, artwork: null, duration: null, position: null, positionAt: null };
  function track(ctx, player, queue2) {
    const first = lead(player), now = state(player);
    if (now === "idle") return none;
    const song = queue2?.current_item, media2 = first.current_media ?? player.current_media;
    if (!song && !media2) return none;
    const item = song?.media_item, length = song ? song.duration : media2.duration;
    const at = song ? { position: queue2.elapsed_time, at: queue2.elapsed_time_last_updated } : { position: media2.elapsed_time ?? first.elapsed_time, at: media2.elapsed_time_last_updated ?? first.elapsed_time_last_updated };
    const place = at.position === null || !at.at ? null : position(song ? queue2.queue_id : first.player_id, `${song?.queue_item_id ?? media2.title} ${now}`, now === "playing", Math.max(0, at.position), at.at);
    return {
      // A radio station names the song it plays in the player, not in the queue.
      title: short((item?.media_type === "radio" ? media2?.title : item?.name) || media2?.title || item?.name || song?.name, 256) || null,
      artist: short(artists(item) || media2?.artist, 256) || null,
      album: short(item?.album?.name || media2?.album, 256) || null,
      artwork: (song && (picture2(ctx, song.image, 512) ?? picture2(ctx, cover2(item), 512))) ?? pictured(ctx, media2?.image_url),
      duration: length && length > 0 ? length : null,
      position: place && place.position,
      positionAt: place && iso(place.at)
    };
  }
  function report3(ctx, player) {
    if (!player.available) return null;
    const queue2 = playing(player), first = lead(player);
    const source = queue2 ? null : first.source_list?.find(({ id: id2 }) => id2 === first.active_source) ?? null;
    const now = track(ctx, player, queue2), own2 = !!queue2 && !queue2.is_dynamic;
    const can = (what) => queue2 ? queue2.items > 0 : !!source?.[what];
    const level2 = player.type === "group" ? player.group_volume : player.volume_level;
    const volume = player.volume_control === "none" || level2 === null ? null : Math.round(Math.min(100, Math.max(0, level2)));
    return {
      state: state(player),
      isOn: player.powered !== false,
      ...now,
      source: source && short(source.name, 120),
      sources: [],
      app: null,
      shuffle: own2 ? queue2.shuffle_enabled : null,
      repeat: own2 && queue2.repeat_mode !== "unknown" ? queue2.repeat_mode : null,
      repeatModes: own2 ? ["off", "all", "one"] : [],
      volume,
      supports: {
        play: can("can_play_pause"),
        pause: can("can_play_pause"),
        next: can("can_next_previous"),
        previous: can("can_next_previous"),
        seek: can("can_seek") && now.duration !== null,
        setVolume: volume !== null,
        setPower: player.power_control !== "none",
        shuffle: own2,
        repeat: own2,
        source: false
      }
    };
  }
  async function control2(ctx, player, action, args) {
    const player_id = player.player_id, queue_id = playing(player)?.queue_id;
    switch (action) {
      case "play":
      case "pause":
      case "next":
      case "previous":
        return call(ctx, `players/cmd/${action}`, { player_id });
      case "seek":
        return call(ctx, "players/cmd/seek", { player_id, position: Math.round(Number(args.position)) });
      case "setVolume":
        return call(ctx, player.type === "group" ? "players/cmd/group_volume" : "players/cmd/volume_set", { player_id, volume_level: args.volume });
      case "setPower":
        return call(ctx, "players/cmd/power", { player_id, powered: args.isOn });
      case "setShuffle":
        if (queue_id) return call(ctx, "player_queues/shuffle", { queue_id, shuffle_enabled: args.shuffle });
        break;
      case "setRepeat":
        if (queue_id) return call(ctx, "player_queues/repeat", { queue_id, repeat_mode: args.repeat });
    }
    throw new Error(`${player.name} can\u2019t do that now.`);
  }

  // src/page.ts
  var cut = (words3, length) => words3 && short(words3, length);
  function report4(ctx, player) {
    const media2 = report3(ctx, player), queue2 = report2(ctx, player), group3 = group2(ctx, player);
    if (!media2 || !queue2 || !group3) return null;
    const { state: state2, duration, position: position2, positionAt, shuffle, artwork, supports } = media2, { note, liked: liked2, until, left } = queue2;
    return {
      note,
      state: state2,
      title: cut(media2.title, longest.name),
      artist: cut(media2.artist, longest.line),
      album: cut(media2.album, longest.name),
      artwork,
      duration,
      position: position2,
      positionAt,
      shuffle,
      seek: supports.seek,
      volume: group3.volume,
      liked: liked2,
      until,
      left,
      items: queue2.items.filter(({ now }) => !now).slice(0, most.pageSongs).map(({ now, ...song }) => song),
      speakers: group3.rows.slice(0, most.pageSpeakers / 4)
    };
  }
  function control3(ctx, player, action, args) {
    switch (action) {
      case "jump":
        return control(ctx, player, "play", args);
      case "remove":
      case "like":
        return control(ctx, player, action, args);
      case "leave":
        return regroup(ctx, player, "remove", args);
      case "add":
      case "setVolume":
        return regroup(ctx, player, action, args);
      default:
        return control2(ctx, player, action, args);
    }
  }

  // src/shelves.ts
  var minute = 6e4;
  var kinds = { album: "Album", artist: "Artist", audiobook: "Audiobook", playlist: "Playlist", podcast: "Podcast", podcast_episode: "Episode", radio: "Radio", track: "Song" };
  var recent = { limit: most.covers, order_by: "last_played_desc" };
  var shelves = {
    recents: { title: "Recents", empty: "Nothing played yet", fresh: 5 * minute, read: (ctx) => call(ctx, "music/recently_played_items", { limit: most.covers, media_types: ["album", "artist", "audiobook", "playlist", "podcast", "radio", "track"], fully_played_only: false, user_initiated_only: true }) },
    playlists: { title: "Playlists", empty: "No playlists yet", fresh: 15 * minute, read: (ctx) => call(ctx, "music/playlists/library_items", recent) },
    albums: { title: "Albums", empty: "No albums yet", fresh: 15 * minute, read: (ctx) => call(ctx, "music/albums/library_items", recent) },
    radio: { title: "Radio", empty: "No radio stations yet", fresh: 15 * minute, read: (ctx) => call(ctx, "music/radios/library_items", recent) },
    added: { title: "Recently added", empty: "Nothing added yet", fresh: 15 * minute, read: (ctx) => call(ctx, "music/albums/library_items", { limit: most.covers, order_by: "timestamp_added_desc" }) },
    foryou: { title: "For you", empty: "No suggestions yet", fresh: 30 * minute, read: suggested }
  };
  var own = "recommendations";
  async function suggested(ctx) {
    const rows = await call(ctx, "music/recommendations"), services = rows.filter(({ provider }) => provider !== own).slice(0, 4);
    const chosen = services.length ? services : rows.filter(({ item_id }) => item_id === "forgotten_albums" || item_id === "random_albums");
    const found = await Promise.all(chosen.map(({ provider, item_id }) => call(ctx, "music/recommendations/items", { provider, item_id }).catch(() => [])));
    const all = Array.from({ length: Math.max(0, ...found.map(({ length }) => length)) }, (_, turn) => found.flatMap((items) => items[turn] ?? [])).flat();
    return all.filter((item, index) => all.findIndex(({ uri }) => uri === item.uri) === index);
  }
  function id(uri) {
    let one = 2166136261, two = 16777619;
    for (let index = 0; index < uri.length; index++) {
      one = Math.imul(one ^ uri.charCodeAt(index), 16777619);
      two = Math.imul(two ^ uri.charCodeAt(index), 1540483477);
    }
    return (one >>> 0).toString(36) + (two >>> 0).toString(36);
  }
  var covers = /* @__PURE__ */ new Map();
  var kept3 = /* @__PURE__ */ new Map();
  var played = () => {
    kept3.delete("recents");
  };
  var forget = () => {
    kept3.clear();
  };
  function read3(ctx, name) {
    const known = kept3.get(name), shelf = shelves[name];
    if (known && ctx.now() - known.at < shelf.fresh) return known.items;
    const items = shelf.read(ctx);
    kept3.set(name, { at: ctx.now(), items });
    items.catch(() => {
      if (kept3.get(name)?.items === items) kept3.delete(name);
    });
    return items;
  }
  async function report5(ctx, shelf, tap) {
    const how2 = tap === "next" || tap === "add" ? tap : "now";
    const name = typeof shelf === "string" && shelf in shelves ? shelf : "recents", { title: title2, empty } = shelves[name];
    const items = (await read3(ctx, name)).filter(({ uri, is_playable }) => uri && is_playable !== false).slice(0, most.covers).map((item) => {
      const key = id(item.uri);
      covers.set(key, item);
      return { id: key, title: short(item.name, longest.line), line: short(artists(item) || (kinds[item.media_type] ?? ""), longest.line), picture: picture2(ctx, cover2(item)), how: how2 };
    });
    const rows = inFours(items, "id", "title", "line", "picture").map((row) => ({ ...row, how: how2 }));
    return { title: title2, note: items.length ? "" : empty, cover: items[0]?.picture ?? null, items, rows };
  }
  async function play(ctx, player, args) {
    const item = covers.get(String(args.id));
    if (!item) throw new Error("That is no longer in the library.");
    const option = args.how === "now" ? item.media_type === "track" ? "play" : "replace" : args.how;
    return call(ctx, "player_queues/play_media", { queue_id: playing(player)?.queue_id ?? lead(player).player_id, media: item.uri, option });
  }

  // src/module.ts
  var media = "media.playback.v1";
  var prefix = "player/";
  var whole = "listening";
  var speaker = (key) => key.startsWith(prefix) ? players.get(key.slice(prefix.length)) : void 0;
  var parts = { [media]: report3, [queue.name]: report2, [group.name]: group2, [elsewhere.name]: elsewhere2, [page.name]: report4 };
  var reportsOf = (ctx, player) => Object.entries(parts).map(([capability, report7]) => ({ key: prefix + player.player_id, capability, value: report7(ctx, player) }));
  var part = (ctx, work) => work.catch((error) => {
    ctx.log("warn", error.message);
    return null;
  });
  var told = /* @__PURE__ */ new Map();
  var news = (reports) => reports.filter(({ key, capability, value }) => {
    const name = `${key} ${capability}`, words3 = JSON.stringify(value);
    return told.get(name) !== words3 && !!told.set(name, words3);
  });
  var started = null;
  async function announce(ctx) {
    const now = new Set([...players.values()].filter((player) => shown(player) && player.playback_state === "playing" && lead(player) === player).map(({ player_id }) => player_id));
    if (!started) {
      started = new Map([...now].map((id2) => [id2, null]));
      return;
    }
    for (const [id2, event] of started) if (!now.has(id2)) {
      started.delete(id2);
      if (event) await ctx.events.resolve(event).catch(() => {
      });
    }
    for (const id2 of now) if (!started.has(id2)) started.set(id2, await ctx.events.raise("media.playing", { key: prefix + id2 }).catch(() => null));
  }
  var { identify, catalog, refresh, report: report6, message, invoke } = defineRuntimeModule({
    async identify(ctx) {
      const found = await version(ctx);
      return found && `Music Assistant ${found}`;
    },
    async catalog(ctx) {
      if (await version(ctx) === null) throw new Error("There\u2019s no Music Assistant at this address.");
      await read2(ctx);
      forget();
      await connect(ctx);
      await announce(ctx);
      const listed = [...players.values()].filter(shown).sort((one, other) => one.name.localeCompare(other.name));
      return [
        { key: whole, label: "Listening", icon: "bar_chart", order: 0, timed: true, capabilities: [listening.name] },
        ...listed.map(({ player_id, name, type }, order) => ({ key: prefix + player_id, label: name.slice(0, 80) || "Speaker", icon: type === "group" ? "speaker_group" : "speaker", order: order + 1, capabilities: [...Object.keys(parts), library.name] }))
      ];
    },
    async refresh(ctx, keys) {
      await upToDate(ctx);
      const reports = keys.flatMap((key) => {
        const player = speaker(key);
        return player ? reportsOf(ctx, player) : [];
      });
      news(reports);
      const slow = await Promise.all(keys.map(async (key) => key === whole ? { key, capability: listening.name, value: await part(ctx, report(ctx)) } : { key, capability: library.name, value: speaker(key)?.available ? await part(ctx, report5(ctx)) : null }));
      return [...reports, ...slow];
    },
    /** The Library widget says which shelf it shows, and what a tap does. */
    report: (ctx, { capability, settings }) => capability === library.name ? report5(ctx, settings.shelf, settings.tap) : null,
    async message(ctx, events) {
      const { listed, changed, played: played2 } = await hear(ctx, events);
      if (played2) played();
      if (listed) await ctx.resources.reload();
      if (!changed) return [];
      await announce(ctx);
      return news([...players.values()].filter(shown).flatMap((player) => reportsOf(ctx, player)));
    },
    async invoke(ctx, { key, capability, action, args }) {
      const player = speaker(key);
      if (!player) return "declined";
      try {
        if (capability === media) await control2(ctx, player, action, args);
        else if (capability === queue.name) await control(ctx, player, action, args);
        else if (capability === group.name) await regroup(ctx, player, action, args);
        else if (capability === elsewhere.name) await bring(ctx, player, args);
        else if (capability === page.name) await control3(ctx, player, action, args);
        else if (capability === library.name) await play(ctx, player, args);
        else return "declined";
        return "accepted";
      } catch (error) {
        ctx.log("warn", error.message);
        return "declined";
      }
    }
  });
  return __toCommonJS(module_exports);
})();
