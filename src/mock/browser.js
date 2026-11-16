/**
 * Mock do ambiente NUI/FiveM usado exclusivamente no navegador durante o dev.
 * Simula callbacks fetchNui, mensagens SendNUIMessage e o estado do server
 * (Locations/Settings/Airdrops ativos) — não há fluxo de jogador nesse
 * resource (painel admin), só as telas Localidades/Ao Vivo.
 */
import isBrowser from "@utils/isBrowser";

if (import.meta.env.DEV && isBrowser()) {

  const notifyResult = (success, message, result = success) => {
    if (message) {
      window.postMessage({
        Action: "Notify",
        Payload: { Title: success ? "Sucesso" : "Atenção", Message: message, Type: success ? "verde" : "amarelo" },
      }, "*");
    }

    return result;
  };

  const RESOURCE = "airdrop";
  const THEME_URL = "https://cdn.atmus.dev.br/theme.json";
  const BACKGROUND_URL = "https://cdn.atmus.dev.br/background-blur.jpg";
  const FAVICON_URL = "https://cdn.atmus.dev.br/favicon.png";

  const clone = (value) => JSON.parse(JSON.stringify(value));
  const send = (Action, Payload) => window.postMessage({ Action, Payload }, "*");

  // Mesma lista de loot das 11 localidades legadas (server/migrate.lua LegacyLoots).
  const LEGACY_LOOTS = [
    { Item: "meth", Chance: 100, Min: 10, Max: 15 },
    { Item: "gauze", Chance: 100, Min: 3, Max: 5 },
    { Item: "WEAPON_PISTOL_MK2", Chance: 100, Min: 7, Max: 10 },
    { Item: "WEAPON_HEAVYPISTOL", Chance: 100, Min: 3, Max: 8 },
    { Item: "WEAPON_TACTICALRIFLE", Chance: 100, Min: 3, Max: 5 },
    { Item: "WEAPON_FNFAL", Chance: 100, Min: 3, Max: 5 },
    { Item: "WEAPON_ASSAULTSMG", Chance: 100, Min: 5, Max: 8 },
  ];

  let nextId = 12;
  // Mesmas 11 localidades legadas de server/migrate.lua LegacyLocations, no formato "admin" (Multiplier
  // aninhado, igual ApplyLocationRow monta no server real).
  let locations = [
    { Name: "CayoPerico", Survival: 250.0, Coords: { x: 4854.23, y: -5644.76, z: 23.79, Heading: 121.89 } },
    { Name: "Cassino", Survival: 250.0, Coords: { x: 1137.62, y: 331.71, z: 90.29, Heading: 107.71 } },
    { Name: "Fazenda", Survival: 250.0, Coords: { x: 1381.92, y: 1367.61, z: 102.42, Heading: 302.42 } },
    { Name: "Trevor", Survival: 250.0, Coords: { x: 536.88, y: 2950.28, z: 38.86, Heading: 353.19 } },
    { Name: "Grapeseed", Survival: 250.0, Coords: { x: 2029.55, y: 4901.33, z: 41.74, Heading: 22.92 } },
    { Name: "Sandy", Survival: 250.0, Coords: { x: 2092.62, y: 3367.63, z: 44.88, Heading: 131.69 } },
    { Name: "Praia", Survival: 250.0, Coords: { x: -1975.24, y: -620.6, z: 6.31, Heading: 180.65 } },
    { Name: "Aeroporto", Survival: 250.0, Coords: { x: -1247.15, y: -2241.89, z: 12.95, Heading: 137.5 } },
    { Name: "Porto", Survival: 250.0, Coords: { x: 266.52, y: -2822.23, z: 5.03, Heading: 97.78 } },
    { Name: "Petrolifera", Survival: 250.0, Coords: { x: 1299.2, y: -2363.07, z: 50.59, Heading: 151.53 } },
    { Name: "Mirror", Survival: 250.0, Coords: { x: 1080.09, y: -693.31, z: 56.87, Heading: 205.1 } },
  ].map((location, index) => ({
    Id: index + 1,
    Name: location.Name,
    Survival: location.Survival,
    Multiplier: { Min: 2, Max: 4 },
    Coords: location.Coords,
    Loots: clone(LEGACY_LOOTS),
  }));

  const settings = {
    FallDuration: 300,
    DropHeight: 250,
    VehicleDeleteMode: "instant", // 'off' | 'instant' | 'delay'
    VehicleDeleteSeconds: 0,
    AutoStartHours: ["01:00", "09:00", "17:00"],
  };

  // Ids com evento ativo agora + contagem de jogadores na área — mantidos como Set/objeto aqui só
  // por conveniência de mutação local no mock; no fio (send/callback) sempre viram ARRAY, igual ao
  // server real (server/core.lua SyncGlobalAirdrops / server/admin.lua airdrop:AdminLive), pra nunca
  // virar uma tabela indexada só por Id numérico e cair na ambiguidade array/objeto do serializador.
  let activeIds = new Set([9]); // "Porto" já nasce com um evento ativo, pra Ao Vivo ter algo pra mostrar
  let activeCounts = { 9: 3 };

  const liveArray = () =>
    Array.from(activeIds).map((id) => ({ Id: id, ActiveCount: activeCounts[id] || 0 }));

  const adminPayload = (Form) => ({
    Locations: clone(locations),
    Settings: clone(settings),
    ...(Form ? { Form: clone(Form) } : {}),
  });

  if (typeof window.GetParentResourceName !== "function") {
    window.GetParentResourceName = () => RESOURCE;
  }

  const realFetch = window.fetch.bind(window);
  let themeCache = null;

  const getTheme = async () => {
    if (!themeCache) {
      try {
        const response = await realFetch(THEME_URL);
        themeCache = await response.json();
      } catch (error) {
        console.warn("[mock] Falha ao buscar o tema; usando defaults.", error);
        themeCache = { main: "#5865f2", mainText: "#ffffff" };
      }
    }
    return { ...themeCache };
  };

  const callbacks = {
    Theme: getTheme,

    AdminClose: () => {
      console.log("[mock] AdminClose");
      return true;
    },

    SaveLocation: (body) => {
      const name = (body.Name || "").trim();
      if (!name) return notifyResult(false, "Informe um nome para a localidade.");
      if (!body.Coords) return notifyResult(false, "Capture a posição da localidade.");

      const multiplierMin = Number(body.MultiplierMin) || 1;
      const multiplierMax = Number(body.MultiplierMax) || 1;
      if (multiplierMin < 1 || multiplierMax < multiplierMin)
        return notifyResult(false, "Multiplicador inválido — o máximo precisa ser maior ou igual ao mínimo.");

      for (const loot of body.Loots || []) {
        const item = (loot.Item || "").trim();
        const chance = Number(loot.Chance);
        const min = Number(loot.Min);
        const max = Number(loot.Max);
        if (!item || Number.isNaN(chance) || chance < 0 || chance > 100 || Number.isNaN(min) || Number.isNaN(max) || max < min)
          return notifyResult(false, "Preencha item, chance (0-100) e quantidade (min ≤ max) de todos os loots.");
      }

      const current = body.Id ? locations.find((location) => location.Id === body.Id) : null;
      const saved = {
        Id: current ? current.Id : nextId++,
        Name: name,
        Survival: Number(body.Survival) || 250,
        Multiplier: { Min: multiplierMin, Max: multiplierMax },
        Coords: clone(body.Coords),
        Loots: clone(body.Loots || []),
      };

      const index = locations.findIndex((location) => location.Id === saved.Id);
      if (index >= 0) locations.splice(index, 1, saved);
      else locations.push(saved);
      locations.sort((a, b) => a.Id - b.Id);

      return notifyResult(true, current ? "Localidade atualizada." : "Localidade criada.", clone(saved));
    },

    DeleteLocation: ({ Id }) => {
      if (activeIds.has(Id))
        return notifyResult(false, "Finalize o evento ativo antes de excluir a localidade.");
      locations = locations.filter((location) => location.Id !== Id);
      return true;
    },

    GoToLocation: ({ Id }) => {
      const location = locations.find((item) => item.Id === Id);
      if (!location) return false;
      console.log(`[mock] Teleporte simulado para a localidade #${Id}.`);
      return { ...clone(location.Coords) };
    },

    SelectLocationPoint: (body) => {
      const form = clone(body);
      form.Coords = {
        x: -30 + Math.random() * 60,
        y: -30 + Math.random() * 60,
        z: 30,
        Heading: Math.floor(Math.random() * 360),
      };
      setTimeout(() => send("AdminClose"), 10);
      setTimeout(() => send("AdminOpen", adminPayload(form)), 400);
      return true;
    },

    SaveSettings: (body) => {
      const fallDuration = Number(body.FallDuration);
      const dropHeight = Number(body.DropHeight);
      const seconds = Number(body.VehicleDeleteSeconds);

      if (!fallDuration || fallDuration < 1)
        return notifyResult(false, "Informe uma duração de queda válida.");
      if (!dropHeight || dropHeight < 1)
        return notifyResult(false, "Informe uma altura de queda válida.");
      if (!["off", "instant", "delay"].includes(body.VehicleDeleteMode))
        return notifyResult(false, "Selecione um modo válido de deleção de veículo.");
      if (body.VehicleDeleteMode === "delay" && (!seconds || seconds < 1))
        return notifyResult(false, "Informe um atraso em segundos válido.");

      const hours = [...new Set((body.AutoStartHours || []).filter((hour) => /^\d\d:\d\d$/.test(hour)))].sort();

      Object.assign(settings, {
        FallDuration: fallDuration,
        DropHeight: dropHeight,
        VehicleDeleteMode: body.VehicleDeleteMode,
        VehicleDeleteSeconds: body.VehicleDeleteMode === "delay" ? seconds : 0,
        AutoStartHours: hours,
      });

      return notifyResult(true, "Configurações salvas.", clone(settings));
    },

    StartLocation: ({ Id }) => {
      if (!locations.some((location) => location.Id === Id))
        return notifyResult(false, "Localidade não encontrada.");
      if (activeIds.has(Id)) return notifyResult(false, "Já existe um evento ativo nessa localidade.");

      activeIds.add(Id);
      activeCounts[Id] = 0;
      setTimeout(() => send("LiveActiveUpdated", Array.from(activeIds)), 20);
      return true;
    },

    FinishLocation: ({ Id }) => {
      if (!activeIds.has(Id)) return notifyResult(false, "Nenhum evento ativo nessa localidade.");
      activeIds.delete(Id);
      delete activeCounts[Id];
      setTimeout(() => send("LiveActiveUpdated", Array.from(activeIds)), 20);
      return true;
    },

    Live: () => liveArray(),
  };

  window.fetch = async (input, init) => {
    const url = typeof input === "string" ? input : (input?.url ?? "");
    const match = /^https?:\/\/(?:airdrop|vrp|nui-fallback)\/(.+)$/.exec(url);
    if (!match) return realFetch(input, init);

    let body = {};
    try {
      if (init?.body) body = JSON.parse(init.body);
    } catch {
      // Corpo não-JSON: mantém objeto vazio.
    }

    const handler = callbacks[match[1]];
    const data = handler ? await handler(body) : {};
    console.log(`[mock] ${match[1]}`, body, data);
    return new Response(JSON.stringify(data ?? {}), {
      status: 200,
      headers: { "Content-Type": "application/json" },
    });
  };

  const applyAssets = () => {
    let icon = document.querySelector("link[rel~='icon']");
    if (!icon) {
      icon = document.createElement("link");
      icon.rel = "icon";
      document.head.appendChild(icon);
    }
    icon.href = FAVICON_URL;

    const style = document.body.style;
    style.backgroundImage = `url("${BACKGROUND_URL}")`;
    style.backgroundSize = "cover";
    style.backgroundPosition = "center";
    style.backgroundRepeat = "no-repeat";
  };
  if (document.body) applyAssets();
  else document.addEventListener("DOMContentLoaded", applyAssets);

  window.nui = {
    send,
    openAdmin: () => send("AdminOpen", adminPayload()),
    closeAdmin: () => send("AdminClose"),
    /** Abre o admin já com uma Localidade em edição (1-11) */
    openLocation: (id) => {
      const location = locations.find((item) => item.Id === Number(id));
      if (!location) {
        console.warn("[mock] localidade não encontrada:", id);
        return;
      }
      send("AdminOpen", adminPayload(location));
    },
    /** Simula LocationUpdated/LocationRemoved isolados (ex.: outro admin editando) */
    broadcastLocation: (id) => {
      const location = locations.find((item) => item.Id === Number(id));
      if (location) send("LocationUpdated", clone(location));
    },
    removeLocationBroadcast: (id) => send("LocationRemoved", Number(id)),
    /** Inicia/finaliza um evento e atualiza o status ao vivo */
    startLocation: (id) => {
      activeIds.add(Number(id));
      activeCounts[Number(id)] = activeCounts[Number(id)] || 0;
      send("LiveActiveUpdated", Array.from(activeIds));
    },
    finishLocation: (id) => {
      activeIds.delete(Number(id));
      delete activeCounts[Number(id)];
      send("LiveActiveUpdated", Array.from(activeIds));
    },
    /** Ajusta a contagem de jogadores ativos numa localidade (testa o contador em tempo real) */
    setActiveCount: (id, count = 1) => {
      if (!activeIds.has(Number(id))) {
        console.warn("[mock] nenhum evento ativo nessa localidade:", id);
        return;
      }
      activeCounts[Number(id)] = count;
    },
    reset: () => window.location.reload(),
  };

  setTimeout(() => {
    send("AdminOpen", adminPayload());
    console.log(
      [
        "%c[mock] airdrop pronto. Helpers disponíveis em window.nui:",
        "  nui.openAdmin()                       // reabre a lista de localidades",
        "  nui.openLocation(1)                   // abre uma localidade para edição",
        "  nui.closeAdmin()                      // fecha o painel",
        "  nui.broadcastLocation(2)              // simula LocationUpdated",
        "  nui.removeLocationBroadcast(3)        // simula LocationRemoved",
        "  nui.startLocation(2)                  // inicia um evento (Ao Vivo)",
        "  nui.finishLocation(9)                 // finaliza o evento do Porto",
        "  nui.setActiveCount(9, 5)              // ajusta a contagem de jogadores ativos",
        "  nui.send('AdminOpen', payload)        // envia qualquer evento",
        "  nui.reset()                           // restaura o seed",
      ].join("\n"),
      "font-weight:bold",
    );
  }, 50);
}
