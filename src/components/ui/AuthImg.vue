<script setup lang="ts">
import { computed, ref, toRef, watch, onMounted, onBeforeUnmount, nextTick } from "vue";
import { useAuthImage } from "@/composables/useAuthImage";
import { useTheme } from "@/composables/useTheme";
import gsap from "gsap";

const props = withDefaults(
  defineProps<{
    src?: string | null;
    alt?: string;
    fallback?: string;
    lazy?: boolean;
  }>(),
  { lazy: true },
);

const { theme } = useTheme();

// Lazy loading: defer src until element is near viewport
const isIntersected = ref(false);
const wrapperRef = ref<HTMLElement | null>(null);
let observer: IntersectionObserver | null = null;

const effectiveSrc = computed(() => {
  if (!props.lazy || isIntersected.value) return props.src;
  return null;
});

const { blobUrl, error } = useAuthImage(toRef(effectiveSrc));
const imgSrc = computed(() => blobUrl.value || props.fallback || undefined);

// Skeleton shimmer animation
const skeletonRef = ref<HTMLElement | null>(null);
let shimmerTween: gsap.core.Tween | null = null;

function startShimmer() {
  if (!skeletonRef.value) return;
  shimmerTween = gsap.to(skeletonRef.value, {
    opacity: 0.4,
    duration: 0.8,
    repeat: -1,
    yoyo: true,
    ease: "sine.inOut",
  });
}

function stopShimmer() {
  if (shimmerTween) {
    shimmerTween.kill();
    shimmerTween = null;
  }
}

// Fade-in when image loads
const imgRef = ref<HTMLImageElement | null>(null);

watch(blobUrl, async (newVal, oldVal) => {
  if (newVal && !oldVal) {
    await nextTick();
    if (imgRef.value) {
      gsap.fromTo(imgRef.value, { opacity: 0 }, { opacity: 1, duration: 0.3, ease: "power1.out" });
    }
  }
});

// Skeleton shimmer lifecycle
watch(
  () => !imgSrc.value && !error.value,
  async (showSkeleton) => {
    if (showSkeleton) {
      await nextTick();
      startShimmer();
    } else {
      stopShimmer();
    }
  },
  { immediate: true },
);

// IntersectionObserver setup
onMounted(() => {
  if (!props.lazy) {
    isIntersected.value = true;
    return;
  }

  if (wrapperRef.value) {
    observer = new IntersectionObserver(
      (entries) => {
        const entry = entries[0];
        if (entry?.isIntersecting) {
          isIntersected.value = true;
          observer?.disconnect();
          observer = null;
        }
      },
      { rootMargin: "200px" },
    );
    observer.observe(wrapperRef.value);
  }
});

onBeforeUnmount(() => {
  observer?.disconnect();
  stopShimmer();
});
</script>

<template>
  <div ref="wrapperRef" class="relative">
    <!-- Skeleton placeholder -->
    <div
      v-if="!imgSrc && !error"
      ref="skeletonRef"
      class="absolute inset-0 rounded"
      :class="theme === 'dark' ? 'bg-stone-700' : 'bg-stone-200'"
    />

    <!-- Image -->
    <img v-if="imgSrc" ref="imgRef" :src="imgSrc" :alt="alt" v-bind="$attrs" />
  </div>
</template>
