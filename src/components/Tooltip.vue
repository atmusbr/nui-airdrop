<script setup>
/**
 * Tooltip de item — singleton montado uma vez na raiz do app (ver App.vue),
 * lendo de @stores/tooltip. Mirror de crafting/Tooltip.vue, adaptado pros
 * Loots do airdrop: sem seção de insumos (não existe aqui), estatísticas
 * trocadas por Chance/Quantidade (a faixa do loot), mantendo Peso/Economia/
 * Raridade (unitários) quando o item tiver esses campos.
 */
import { computed, ref, onMounted, onUnmounted } from "vue";
import { tooltip } from "@stores/tooltip";
import { theme } from "@stores/theme";
import Corner from "@icons/Corner.vue";

const tooltipRef = ref(null);
const rarityNames = {
  common: "Comum",
  rare: "Raro",
  epic: "Épico",
  legendary: "Lendário",
};

const quantityLabel = computed(() => {
  const item = tooltip.item;
  if (!item) return "";
  return item.Min === item.Max ? `${item.Min}` : `${item.Min}–${item.Max}`;
});

const style = computed(() => {
  if (!tooltipRef.value)
    return {
      left: `${tooltip.position.x}px`,
      top: `${tooltip.position.y}px`,
      transform: "translate(0, 0)",
    };
  const rect = tooltipRef.value.getBoundingClientRect();
  const vw = window.innerWidth;
  const vh = window.innerHeight;
  let left = tooltip.position.x + 12;
  let top = tooltip.position.y + 12;
  if (left + rect.width > vw) left = vw - rect.width - 10;
  if (left < 0) left = 10;
  if (top + rect.height > vh) top = vh - rect.height - 10;
  if (top < 0) top = 10;
  return { left: `${left}px`, top: `${top}px`, transform: "translate(0, 0)" };
});

onMounted(() => {
  if (tooltipRef.value) document.body.appendChild(tooltipRef.value);
});
onUnmounted(() => {
  if (tooltipRef.value?.parentNode)
    tooltipRef.value.parentNode.removeChild(tooltipRef.value);
});
</script>

<template>
  <Transition name="fade">
    <div
      v-if="tooltip.display"
      ref="tooltipRef"
      class="fixed z-[9999] bg-from/90 py-4 px-5 rounded-md pointer-events-none w-80 text-sm"
      :style="style"
    >
      <div v-if="tooltip.item">
        <h3 class="text-lg font-semibold">{{ tooltip.item.Data.Name }}</h3>
        <p
          v-if="tooltip.item.Data.Description"
          class="text-white/50 text-xs mt-1"
          v-html="tooltip.item.Data.Description"
        />
        <div class="flex items-center gap-2 my-3">
          <div class="flex-1 border-t border-white/10" />
          <div class="size-2 border border-white/10 rotate-45" />
          <div class="flex-1 border-t border-white/10" />
        </div>

        <div class="text-xs space-y-1">
          <div class="flex items-center justify-between gap-2">
            <span class="text-white/50">Chance:</span>
            <span>{{ tooltip.item.Chance }}%</span>
          </div>
          <div class="flex items-center justify-between gap-2">
            <span class="text-white/50">Quantidade:</span>
            <span>x{{ quantityLabel }}</span>
          </div>
          <div
            v-if="tooltip.item.Data.Weight > 0"
            class="flex items-center justify-between gap-2"
          >
            <span class="text-white/50">Peso (un.):</span>
            <span>
              {{
                new Intl.NumberFormat("pt-BR", {
                  minimumFractionDigits: 0,
                  maximumFractionDigits: 3,
                }).format(tooltip.item.Data.Weight)
              }}
              Kg
            </span>
          </div>
          <div
            v-if="tooltip.item.Data.Economy > 0"
            class="flex items-center justify-between gap-2"
          >
            <span class="text-white/50">Valor (un.):</span>
            <span
              >{{ theme.currency
              }}{{
                new Intl.NumberFormat("pt-BR").format(tooltip.item.Data.Economy)
              }}</span
            >
          </div>
          <div
            v-if="tooltip.item.Data.Rarity && rarityNames[tooltip.item.Data.Rarity]"
            class="flex items-center justify-between gap-2"
          >
            <span class="text-white/50">Raridade:</span>
            <span
              :class="{
                'text-common': tooltip.item.Data.Rarity === 'common',
                'text-rare': tooltip.item.Data.Rarity === 'rare',
                'text-epic': tooltip.item.Data.Rarity === 'epic',
                'text-legendary': tooltip.item.Data.Rarity === 'legendary',
              }"
            >
              {{ rarityNames[tooltip.item.Data.Rarity] }}
            </span>
          </div>
        </div>
      </div>
    </div>
  </Transition>
</template>
