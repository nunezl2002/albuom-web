<script setup lang="ts">
import { computed, inject, nextTick, onBeforeUnmount, onMounted, ref, type Ref } from "vue";
import { useRoute, useRouter } from "vue-router";
import { storeToRefs } from "pinia";
import gsap from "gsap";
import {
  useAlbumStore,
  albumControl,
  canEarnStickers,
  type QuizAnswerResult,
} from "@/stores/album";
import { getThemeColors, type ThemeMode } from "@/theme/colors";
import AuthImg from "@/components/ui/AuthImg.vue";
import LandingPage from "@/pages/public/LandingPage.vue";
import VerticalMenu from "@/components/layout/VerticalMenu.vue";

const route = useRoute();
const router = useRouter();
const albumId = computed(() => route.params.id as string);

const theme = inject<Ref<ThemeMode>>("theme", ref<ThemeMode>("light"));
const themeColors = computed(() => getThemeColors(theme?.value || "light"));

const albumStore = useAlbumStore();
const { currentQuestion, loadingQuestion, submittingAnswer, quizRound, quizResults, errorQuiz } =
  storeToRefs(albumStore);

const noMoreUses = computed(() => errorQuiz.value === "No more uses available");

// Album state machine: questions are only allowed in states 5/15/65.
const albumState = computed(() =>
  albumStore.selectedAlbum?.alb_cli_code === albumId.value ? albumStore.selectedAlbum : null,
);
const canEarn = computed(() => canEarnStickers(albumControl(albumState.value)));

// Local state
const selectedAnswer = ref<string | null>(null);
const lastResult = ref<QuizAnswerResult | null>(null);
const showResultModal = ref(false);
const timerProgress = ref(100);

// Template refs
const questionRef = ref<HTMLElement | null>(null);
const modalCardRef = ref<HTMLElement | null>(null);
const optionRefs = ref<(HTMLElement | null)[]>([]);

// GSAP refs
let timerTween: gsap.core.Tween | null = null;
let modalTimeline: gsap.core.Timeline | null = null;
let questionTimeline: gsap.core.Timeline | null = null;

const options = computed(() => {
  const q = currentQuestion.value;
  if (!q) return [];
  const all = [
    { letter: "A", text: q.alb_que_opc1 },
    { letter: "B", text: q.alb_que_opc2 },
    { letter: "C", text: q.alb_que_opc3 },
    { letter: "D", text: q.alb_que_opc4 },
    { letter: "E", text: q.alb_que_opc5 },
  ];
  return all.filter((o) => o.text && o.text.trim() !== "");
});

function circleClass(i: number): string {
  const resultIdx = i - 1;
  const result = quizResults.value[resultIdx];
  const isCurrent = i === quizRound.value;

  if (result === "correct") {
    return "bg-green-500 text-white border-green-600";
  }
  if (result === "incorrect" || result === "unanswered") {
    return "bg-red-500 text-white border-red-600";
  }
  // Default: teal
  if (isCurrent) {
    return "bg-[#0d5956] text-white border-[#167a76] ring-2 ring-[#167a76]/50";
  }
  return "bg-[#0d5956] text-white border-[#0d5956]/60";
}

function optionClass(letter: string): string {
  const base =
    "w-full text-left px-4 py-3 rounded-xl font-medium transition-colors border-2 cursor-pointer";

  if (selectedAnswer.value === letter) {
    return `${base} bg-[#167a76] text-white border-[#167a76]`;
  }
  if (selectedAnswer.value) {
    return `${base} opacity-50 cursor-not-allowed ${
      theme.value === "dark"
        ? "border-stone-700 text-stone-400 bg-stone-800"
        : "border-stone-200 text-stone-400 bg-stone-50"
    }`;
  }
  return `${base} ${
    theme.value === "dark"
      ? "border-stone-600 text-stone-200 bg-stone-800 hover:border-[#167a76] hover:bg-[#167a76]/10"
      : "border-stone-300 text-stone-700 bg-white hover:border-[#167a76] hover:bg-[#167a76]/5"
  }`;
}

function startTimer() {
  const q = currentQuestion.value;
  if (!q) return;
  timerProgress.value = 100;
  timerTween = gsap.to(timerProgress, {
    value: 0,
    duration: q.time,
    ease: "none",
    onComplete: handleTimeout,
  });
}

function killTimer() {
  if (timerTween) {
    timerTween.kill();
    timerTween = null;
  }
}

function animateQuestionIn() {
  if (!questionRef.value) return;
  questionTimeline = gsap.timeline();
  questionTimeline.fromTo(
    questionRef.value,
    { opacity: 0, y: 30 },
    { opacity: 1, y: 0, duration: 0.4, ease: "power2.out" },
  );
  const opts = optionRefs.value.filter(Boolean);
  if (opts.length) {
    questionTimeline.fromTo(
      opts,
      { opacity: 0, x: -20 },
      { opacity: 1, x: 0, duration: 0.3, stagger: 0.08, ease: "power2.out" },
      "-=0.2",
    );
  }
}

async function startQuiz() {
  // Skip when the album state doesn't allow earning stickers (the 403 is the safety net).
  if (albumState.value && !canEarn.value) return;
  albumStore.resetQuiz();
  albumStore.quizRound = 1;
  selectedAnswer.value = null;
  lastResult.value = null;
  showResultModal.value = false;
  await albumStore.fetchQuestion(albumId.value);
  await nextTick();
  animateQuestionIn();
  startTimer();
}

function handleTimeout() {
  if (selectedAnswer.value) return;
  selectedAnswer.value = null;
  lastResult.value = "unanswered";
  albumStore.quizResults.push("unanswered");
  showResultModalFn();
}

async function selectAnswer(letter: string) {
  if (selectedAnswer.value || submittingAnswer.value) return;
  selectedAnswer.value = letter;
  killTimer();
  const result = await albumStore.submitAnswer(albumId.value, letter);
  const finalResult: QuizAnswerResult = result ?? "unanswered";
  lastResult.value = finalResult;
  albumStore.quizResults.push(finalResult);
  showResultModalFn();
}

async function showResultModalFn() {
  showResultModal.value = true;
  await nextTick();
  if (modalCardRef.value) {
    modalTimeline = gsap.timeline();
    modalTimeline.fromTo(
      modalCardRef.value,
      { scale: 0.5, opacity: 0 },
      { scale: 1, opacity: 1, duration: 0.4, ease: "back.out(1.7)" },
    );
  }
}

async function continueQuiz() {
  // Animate modal out
  if (modalCardRef.value && modalTimeline) {
    await gsap.to(modalCardRef.value, {
      scale: 0.8,
      opacity: 0,
      duration: 0.25,
      ease: "power2.in",
    });
  }
  showResultModal.value = false;

  if (quizRound.value >= 5) {
    albumStore.resetQuiz();
    router.back();
    return;
  }

  albumStore.quizRound++;
  selectedAnswer.value = null;
  lastResult.value = null;
  await albumStore.fetchQuestion(albumId.value);
  if (noMoreUses.value || errorQuiz.value) return;
  await nextTick();
  animateQuestionIn();
  startTimer();
}

function exitQuiz() {
  killTimer();
  if (questionTimeline) questionTimeline.kill();
  if (modalTimeline) modalTimeline.kill();
  albumStore.resetQuiz();
  router.back();
}

onMounted(() => {
  startQuiz();
});

onBeforeUnmount(() => {
  killTimer();
  if (questionTimeline) questionTimeline.kill();
  if (modalTimeline) modalTimeline.kill();
  albumStore.resetQuiz();
});
</script>

<template>
  <LandingPage>
    <div class="flex flex-col lg:flex-row items-stretch justify-between min-h-[60vh]">
      <div class="lg:order-2 self-stretch w-full lg:w-auto">
        <VerticalMenu />
      </div>

      <div class="flex-1 w-full lg:order-1 p-4 sm:p-6 md:p-8">
        <!-- Loading -->
        <div
          v-if="loadingQuestion"
          class="flex flex-col items-center justify-center py-16 gap-4"
        >
          <div
            class="w-12 h-12 rounded-full border-4 border-t-transparent animate-spin"
            :class="theme === 'dark' ? 'border-stone-500' : 'border-[#167a76]'"
          ></div>
          <p :class="themeColors.body">Loading question...</p>
        </div>

        <!-- Album state doesn't allow answering questions -->
        <div
          v-else-if="albumState && !canEarn"
          class="flex flex-col items-center justify-center py-16 gap-4"
        >
          <svg
            xmlns="http://www.w3.org/2000/svg"
            fill="currentColor"
            class="w-16 h-16 opacity-40"
            :class="theme === 'dark' ? 'text-stone-500' : 'text-[#0d5956]'"
            viewBox="0 0 16 16"
          >
            <path
              d="M5.255 5.786a.237.237 0 0 0 .241.247h.825c.138 0 .248-.113.266-.25.09-.656.54-1.134 1.342-1.134.686 0 1.314.343 1.314 1.168 0 .635-.374.927-.965 1.371-.673.489-1.206 1.06-1.168 1.987l.003.217a.25.25 0 0 0 .25.246h.811a.25.25 0 0 0 .25-.25v-.105c0-.718.273-.927 1.01-1.486.609-.463 1.244-.977 1.244-2.056 0-1.511-1.276-2.241-2.673-2.241-1.267 0-2.655.59-2.75 2.286zm1.557 5.763c0 .533.425.927 1.01.927.609 0 1.028-.394 1.028-.927 0-.552-.42-.94-1.029-.94-.584 0-1.009.388-1.009.94"
            />
            <path d="M8 15A7 7 0 1 1 8 1a7 7 0 0 1 0 14m0 1A8 8 0 1 0 8 0a8 8 0 0 0 0 16" />
          </svg>
          <h2 :class="[themeColors.heading, 'text-xl sm:text-2xl font-bold text-center']">
            Questions not available
          </h2>
          <p :class="[themeColors.body, 'text-center max-w-sm']">
            This album doesn't allow answering questions right now.
          </p>
          <button
            class="mt-2 px-6 py-2.5 rounded-xl font-bold text-sm uppercase tracking-wide bg-[#0d5956] text-white hover:bg-[#167a76] transition-colors cursor-pointer"
            @click="router.back()"
          >
            Go Back
          </button>
        </div>

        <!-- No more uses today -->
        <div v-else-if="noMoreUses" class="flex flex-col items-center justify-center py-16 gap-4">
          <svg
            xmlns="http://www.w3.org/2000/svg"
            fill="currentColor"
            class="w-16 h-16 opacity-40"
            :class="theme === 'dark' ? 'text-stone-500' : 'text-[#0d5956]'"
            viewBox="0 0 16 16"
          >
            <path
              d="M8 3.5a.5.5 0 0 0-1 0V9a.5.5 0 0 0 .252.434l3.5 2a.5.5 0 0 0 .496-.868L8 8.71z"
            />
            <path d="M8 16A8 8 0 1 0 8 0a8 8 0 0 0 0 16m7-8A7 7 0 1 1 1 8a7 7 0 0 1 14 0" />
          </svg>
          <h2
            :class="[themeColors.heading, 'text-xl sm:text-2xl font-bold text-center']"
          >
            No more attempts today
          </h2>
          <p :class="[themeColors.body, 'text-center max-w-sm']">
            You've used all your available questions. More will be available soon!
          </p>
          <button
            class="mt-2 px-6 py-2.5 rounded-xl font-bold text-sm uppercase tracking-wide bg-[#0d5956] text-white hover:bg-[#167a76] transition-colors cursor-pointer"
            @click="router.back()"
          >
            Go Back
          </button>
        </div>

        <!-- Error -->
        <div v-else-if="errorQuiz && !currentQuestion" class="text-center py-16">
          <p class="text-red-500 text-lg">{{ errorQuiz }}</p>
          <button
            class="mt-4 px-6 py-2 rounded-full font-medium transition-colors cursor-pointer"
            :class="
              theme === 'dark'
                ? 'bg-white/10 text-white hover:bg-white/20'
                : 'bg-[#167a76] text-white hover:bg-[#125e5b]'
            "
            @click="albumStore.fetchQuestion(albumId)"
          >
            Retry
          </button>
        </div>

        <!-- Question -->
        <div v-else-if="currentQuestion" ref="questionRef" class="max-w-2xl mx-auto">
          <!-- Round indicator -->
          <div class="flex justify-center gap-2.5 mb-5">
            <div
              v-for="i in 5"
              :key="i"
              class="w-9 h-9 rounded-lg flex items-center justify-center font-bold text-sm border-2"
              :class="circleClass(i)"
            >
              {{ i }}
            </div>
          </div>

          <!-- Timer bar -->
          <div
            class="w-full h-2 rounded-full overflow-hidden mb-6"
            :class="theme === 'dark' ? 'bg-stone-700' : 'bg-stone-200'"
          >
            <div
              class="h-full rounded-full"
              :class="timerProgress < 20 ? 'bg-red-500' : 'bg-[#167a76]'"
              :style="{ width: timerProgress + '%' }"
            ></div>
          </div>

          <!-- Media: image -->
          <div
            v-if="currentQuestion.alb_que_imagen"
            class="mb-5 rounded-xl overflow-hidden max-h-64 flex items-center justify-center"
            :class="theme === 'dark' ? 'bg-white/5' : 'bg-stone-50'"
          >
            <AuthImg
              :src="currentQuestion.alb_que_imagen"
              alt="Question image"
              class="max-h-64 object-contain"
            />
          </div>

          <!-- Media: video -->
          <div
            v-else-if="currentQuestion.alb_que_video"
            class="mb-5 rounded-xl overflow-hidden"
          >
            <video
              controls
              preload="auto"
              class="w-full max-h-64"
              :src="currentQuestion.alb_que_video"
            ></video>
          </div>

          <!-- Question text -->
          <h2
            :class="[themeColors.heading, 'text-lg sm:text-xl font-bold text-center mb-6']"
          >
            {{ currentQuestion.alb_que_pre }}
          </h2>

          <!-- Options -->
          <div class="flex flex-col gap-3">
            <button
              v-for="(opt, idx) in options"
              :key="opt.letter"
              :ref="(el) => (optionRefs[idx] = el as HTMLElement | null)"
              :disabled="!!selectedAnswer || submittingAnswer"
              :class="optionClass(opt.letter)"
              @click="selectAnswer(opt.letter)"
            >
              <span class="font-bold mr-2">{{ opt.letter }}.</span>
              {{ opt.text }}
            </button>
          </div>
        </div>

        <!-- No question -->
        <div v-else class="text-center py-16">
          <p :class="themeColors.body">No questions available.</p>
        </div>
      </div>
    </div>

    <!-- Result Modal -->
    <Teleport to="body">
      <div
        v-if="showResultModal"
        class="fixed inset-0 z-50 flex items-center justify-center p-4"
      >
        <div class="absolute inset-0 bg-black/70 backdrop-blur-sm"></div>

        <div
          ref="modalCardRef"
          class="relative z-10 w-[90%] max-w-sm rounded-2xl p-6 shadow-2xl"
          :class="theme === 'dark' ? 'bg-stone-800' : 'bg-stone-100'"
        >
          <!-- Round progress circles -->
          <div class="flex justify-center gap-3 mb-6">
            <div
              v-for="i in 5"
              :key="'modal-' + i"
              class="w-10 h-10 rounded-lg flex items-center justify-center font-bold text-sm border-2"
              :class="circleClass(i)"
            >
              {{ i }}
            </div>
          </div>

          <!-- Result message -->
          <div class="text-center mb-6">
            <template v-if="lastResult === 'correct'">
              <h3 class="text-2xl font-bold text-green-600">Congratulations!</h3>
              <p
                class="mt-1"
                :class="theme === 'dark' ? 'text-stone-300' : 'text-stone-600'"
              >
                You win 1 sticker
              </p>
            </template>
            <template v-else-if="lastResult === 'incorrect'">
              <h3 class="text-2xl font-bold text-red-500">Oops!</h3>
              <p
                class="mt-1"
                :class="theme === 'dark' ? 'text-stone-300' : 'text-stone-600'"
              >
                Incorrect
              </p>
            </template>
            <template v-else>
              <h3
                class="text-2xl font-bold"
                :class="theme === 'dark' ? 'text-stone-300' : 'text-stone-600'"
              >
                Time's up!
              </h3>
              <p
                class="mt-1"
                :class="theme === 'dark' ? 'text-stone-400' : 'text-stone-500'"
              >
                No answer given
              </p>
            </template>
          </div>

          <!-- Action buttons -->
          <div class="flex gap-3">
            <button
              class="flex-1 py-2.5 rounded-xl font-bold text-sm uppercase tracking-wide transition-colors cursor-pointer border-2 border-[#0d5956]"
              :class="
                theme === 'dark'
                  ? 'text-[#167a76] hover:bg-[#167a76]/10'
                  : 'text-[#0d5956] hover:bg-[#0d5956]/5'
              "
              @click="exitQuiz"
            >
              Go Out
            </button>
            <button
              class="flex-1 py-2.5 rounded-xl font-bold text-sm uppercase tracking-wide bg-[#0d5956] text-white hover:bg-[#167a76] transition-colors cursor-pointer"
              @click="continueQuiz"
            >
              Continue
            </button>
          </div>
        </div>
      </div>
    </Teleport>
  </LandingPage>
</template>
