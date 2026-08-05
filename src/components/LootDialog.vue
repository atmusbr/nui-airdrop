<script setup>
/**
 * Dialog de criar/editar um item de Loot dentro do form de Localidade. A lista
 * só é persistida no `SaveLocation` final — este dialog só edita o rascunho
 * local (array `Loots` do form pai), nunca chama fetchNui. Mirror de
 * crafting/RecipeDialog.vue, simplificado: sem sub-lista de insumos, `Item` é
 * texto livre (mistura itens do vRP com hashes de arma — sem catálogo).
 */
import { reactive, watch } from "vue";
import Dialog from "@components/Dialog.vue";
import Input from "@components/Input.vue";
import Box from "@icons/Box.vue";
import { notify } from "@stores/notifications";

const props = defineProps({
  show: { type: Boolean, default: false },
  loot: { default: null }, // null = novo item
});
const emit = defineEmits(["close", "save"]);

const newDraft = () => ({ Item: "", Chance: 100, Min: 1, Max: 1 });
const draft = reactive(newDraft());

watch(
  () => props.show,
  (value) => {
    if (!value) return;
    Object.assign(draft, newDraft(), props.loot ? { ...props.loot } : {});
  },
);

function save() {
  const item = draft.Item.trim();
  const chance = Number(draft.Chance);
  const min = Number(draft.Min);
  const max = Number(draft.Max);

  if (!item) {
    notify({ type: "vermelho", title: "Atenção", text: "Informe o nome do item ou arma." });
    return;
  }
  if (Number.isNaN(chance) || chance < 0 || chance > 100) {
    notify({ type: "vermelho", title: "Atenção", text: "Informe uma chance entre 0 e 100." });
    return;
  }
  if (Number.isNaN(min) || min < 0 || Number.isNaN(max) || max < min) {
    notify({
      type: "vermelho",
      title: "Atenção",
      text: "Informe uma quantidade válida (máximo maior ou igual ao mínimo).",
    });
    return;
  }

  emit("save", { Item: item, Chance: chance, Min: min, Max: max });
}
</script>

<template>
  <Dialog
    :show="show"
    :title="loot ? 'Editar item de loot' : 'Novo item de loot'"
    :icon="Box"
    confirm-text="Salvar item"
    @close="emit('close')"
    @confirm="save"
  >
    <div class="space-y-5 text-left">
      <div class="space-y-2">
        <Input v-model="draft.Item" label="Item ou arma" placeholder="ex.: meth, WEAPON_PISTOL_MK2" />
        <small class="block text-white/40 text-xs px-1">
          Nome interno do item do vRP ou hash de arma (ex.: WEAPON_PISTOL_MK2).
        </small>
      </div>

      <Input v-model="draft.Chance" label="Chance (0-100)" number step="1" :number-min="0" :number-max="100" />

      <div class="grid grid-cols-2 gap-3">
        <Input v-model="draft.Min" label="Quantidade mínima" number step="1" :number-min="0" />
        <Input v-model="draft.Max" label="Quantidade máxima" number step="1" :number-min="0" />
      </div>
    </div>
  </Dialog>
</template>
