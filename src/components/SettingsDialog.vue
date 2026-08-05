<script setup>
/**
 * Dialog de "Configurações" globais do resource. Aberto pelo botão de
 * engrenagem fixo no cabeçalho de Localidades/Ao Vivo — mesmo padrão do
 * SettingsDialog de crafting/domination. VehicleDelete é tri-state
 * (desativado/imediato/com atraso) — vira um seletor de 3 opções com um
 * campo de segundos condicional. AutoStartHours é uma lista de horários
 * "HH:MM" editável (mesmo espírito da lista de Loots).
 */
import { computed, reactive, ref, watch } from "vue";
import Dialog from "@components/Dialog.vue";
import Input from "@components/Input.vue";
import ActionButton from "@components/ActionButton.vue";
import Empty from "@components/Empty.vue";
import SettingsIcon from "@icons/Settings.vue";
import Plus from "@icons/Plus.vue";
import fetchNui from "@utils/fetchNui";
import { notify } from "@stores/notifications";
import { theme } from "@stores/theme";
import { admin } from "@stores/admin";

const props = defineProps({
  show: { type: Boolean },
});
const emit = defineEmits(["close"]);

const VEHICLE_DELETE_MODES = [
  { value: "off", label: "Desativado" },
  { value: "instant", label: "Imediato" },
  { value: "delay", label: "Com atraso" },
];

const form = reactive({
  FallDuration: 300,
  DropHeight: 250,
  VehicleDeleteMode: "instant",
  VehicleDeleteSeconds: 0,
  AutoStartHours: [],
});
const saving = ref(false);
const newHour = ref(0);
const newMinute = ref(0);

const sortedHours = computed(() => [...form.AutoStartHours].sort());

watch(
  () => props.show,
  (value) => {
    if (!value) return;
    Object.assign(form, admin.settings, { AutoStartHours: [...(admin.settings.AutoStartHours || [])] });
  },
);

function addHour() {
  const hour = String(Math.min(23, Math.max(0, Number(newHour.value) || 0))).padStart(2, "0");
  const minute = String(Math.min(59, Math.max(0, Number(newMinute.value) || 0))).padStart(2, "0");
  const value = `${hour}:${minute}`;

  if (form.AutoStartHours.includes(value)) {
    notify({ type: "amarelo", title: "Atenção", text: "Esse horário já está na lista." });
    return;
  }

  form.AutoStartHours.push(value);
}
function removeHour(value) {
  form.AutoStartHours = form.AutoStartHours.filter((hour) => hour !== value);
}

async function save() {
  const fallDuration = Number(form.FallDuration);
  const dropHeight = Number(form.DropHeight);
  const seconds = Number(form.VehicleDeleteSeconds);

  if (!fallDuration || fallDuration < 1) {
    notify({ type: "vermelho", title: "Atenção", text: "Informe uma duração de queda válida." });
    return;
  }
  if (!dropHeight || dropHeight < 1) {
    notify({ type: "vermelho", title: "Atenção", text: "Informe uma altura de queda válida." });
    return;
  }
  if (form.VehicleDeleteMode === "delay" && (!seconds || seconds < 1)) {
    notify({ type: "vermelho", title: "Atenção", text: "Informe um atraso em segundos válido." });
    return;
  }

  saving.value = true;
  try {
    const response = await fetchNui("SaveSettings", {
      FallDuration: fallDuration,
      DropHeight: dropHeight,
      VehicleDeleteMode: form.VehicleDeleteMode,
      VehicleDeleteSeconds: seconds,
      AutoStartHours: form.AutoStartHours,
    });
    if (!response?.Success) {
      notify({
        type: "vermelho",
        title: "Atenção",
        text: response?.Message || "Não foi possível salvar as configurações.",
      });
      return;
    }
    admin.settings = response.Settings || admin.settings;
    notify({ type: "verde", title: "Tudo certo", text: response.Message });
    emit("close");
  } finally {
    saving.value = false;
  }
}
</script>

<template>
  <Dialog
    :show="show"
    title="Configurações"
    :icon="SettingsIcon"
    confirm-text="Salvar"
    :loading="saving"
    width="w-[40rem]"
    @close="emit('close')"
    @confirm="save"
  >
    <div class="space-y-5 text-left">
      <div class="grid grid-cols-2 gap-3">
        <Input v-model="form.FallDuration" label="Duração da queda (s)" number step="1" :number-min="1" />
        <Input v-model="form.DropHeight" label="Altura de queda (m)" number step="1" :number-min="1" />
      </div>

      <div class="space-y-2">
        <p class="text-xs uppercase tracking-widest font-bold text-white/40">
          Deletar veículo ao entrar na zona
        </p>
        <div class="grid grid-cols-3 gap-2">
          <button
            v-for="mode in VEHICLE_DELETE_MODES"
            :key="mode.value"
            type="button"
            :class="[
              'py-2.5 px-3 rounded-md text-sm font-bold ring-1 transition-colors',
              form.VehicleDeleteMode === mode.value
                ? theme.grayscale
                  ? 'bg-white text-from ring-white'
                  : 'bg-main text-mainText ring-main'
                : 'text-white/50 bg-white/5 ring-white/10 hover:bg-white/10 hover:text-white',
            ]"
            @click="form.VehicleDeleteMode = mode.value"
          >
            {{ mode.label }}
          </button>
        </div>
        <Input
          v-if="form.VehicleDeleteMode === 'delay'"
          v-model="form.VehicleDeleteSeconds"
          label="Atraso (segundos)"
          number
          step="1"
          :number-min="1"
        />
      </div>

      <div class="space-y-2">
        <div class="flex items-center justify-between gap-4 border-b border-white/10 pb-2">
          <p class="text-lg font-semibold text-white/50">Início automático</p>
        </div>

        <div class="flex items-end gap-2">
          <div class="w-20">
            <p class="text-xs text-white/40 mb-1 px-1">Hora</p>
            <Input v-model="newHour" number step="1" :number-min="0" :number-max="23" compact />
          </div>
          <div class="w-20">
            <p class="text-xs text-white/40 mb-1 px-1">Minuto</p>
            <Input v-model="newMinute" number step="1" :number-min="0" :number-max="59" compact />
          </div>
          <button
            type="button"
            :class="[
              'h-10 px-4 rounded-md flex items-center justify-center gap-2 text-sm font-bold ring-1 transition-colors shrink-0',
              theme.grayscale
                ? 'text-white bg-white/10 ring-white/20 hover:bg-white hover:text-from'
                : 'text-main bg-main/10 ring-main/20 hover:bg-main hover:text-mainText',
            ]"
            @click="addHour"
          >
            <Plus class="size-4 min-w-4" />
            <span>Adicionar horário</span>
          </button>
        </div>

        <Empty v-if="sortedHours.length === 0" text="Nenhum horário automático configurado." />
        <div v-else class="flex flex-wrap gap-2">
          <div
            v-for="hour in sortedHours"
            :key="hour"
            class="flex items-center gap-2 py-1.5 pl-3 pr-1.5 rounded-md ring-1 ring-white/5 bg-white/5"
          >
            <span class="text-sm">{{ hour }}</span>
            <ActionButton type="destroy" tooltip="Remover horário" @click="removeHour(hour)" />
          </div>
        </div>
      </div>
    </div>
  </Dialog>
</template>
