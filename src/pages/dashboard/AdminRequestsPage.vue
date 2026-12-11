<script setup lang="ts">
import { computed, inject, onMounted, type Ref, ref } from "vue";
import { storeToRefs } from "pinia";
import { getThemeColors, type ThemeMode } from "@/theme/colors";
import {
  useAdminRequestsStore,
  type AdminRequest,
  type AdminRequestStatus,
} from "@/stores/adminRequests";
import ConfirmModal from "@/components/ui/ConfirmModal.vue";
import RejectRequestModal from "@/components/ui/RejectRequestModal.vue";

const theme = inject<Ref<ThemeMode>>("theme", ref<ThemeMode>("light"));
const themeColors = computed(() => getThemeColors(theme?.value || "light"));

const store = useAdminRequestsStore();
const {
  requests,
  pagination,
  loadingRequests,
  errorRequests,
  currentStatus,
  currentPage,
  approving,
  rejecting,
} = storeToRefs(store);

const TABS: { label: string; value: AdminRequestStatus }[] = [
  { label: "Pending", value: "pending" },
  { label: "Approved", value: "approved" },
  { label: "Rejected", value: "rejected" },
];

const lastPage = computed(() => pagination.value?.last_page ?? 1);
const total = computed(() => pagination.value?.total ?? 0);
const fromItem = computed(() => pagination.value?.from ?? 0);
const toItem = computed(() => pagination.value?.to ?? 0);

function switchTab(status: AdminRequestStatus) {
  if (status === currentStatus.value) return;
  store.fetchRequests(status, 1);
}

function nextPage() {
  if (currentPage.value < lastPage.value)
    store.fetchRequests(currentStatus.value, currentPage.value + 1);
}
function prevPage() {
  if (currentPage.value > 1) store.fetchRequests(currentStatus.value, currentPage.value - 1);
}

function statusBadgeClasses(status: AdminRequestStatus) {
  const dark = theme?.value === "dark";
  if (status === "pending")
    return dark ? "bg-amber-500/20 text-amber-200" : "bg-amber-100 text-amber-800";
  if (status === "approved")
    return dark ? "bg-emerald-500/20 text-emerald-200" : "bg-emerald-100 text-emerald-800";
  return dark ? "bg-red-500/20 text-red-200" : "bg-red-100 text-red-700";
}

// Approve flow
const requestToApprove = ref<AdminRequest | null>(null);
const approveError = ref("");
function openApprove(req: AdminRequest) {
  requestToApprove.value = req;
  approveError.value = "";
}
async function confirmApprove() {
  if (!requestToApprove.value) return;
  const { ok, error } = await store.approveRequest(requestToApprove.value.pkid);
  if (!ok) {
    approveError.value = error || "Could not approve request.";
    return;
  }
  requestToApprove.value = null;
}

// Reject flow
const requestToReject = ref<AdminRequest | null>(null);
const rejectError = ref<string | null>(null);
function openReject(req: AdminRequest) {
  requestToReject.value = req;
  rejectError.value = null;
}
async function confirmReject(reason: string) {
  if (!requestToReject.value) return;
  const { ok, error } = await store.rejectRequest(requestToReject.value.pkid, reason);
  if (!ok) {
    rejectError.value = error || "Could not reject request.";
    return;
  }
  requestToReject.value = null;
}

onMounted(() => {
  store.fetchRequests("pending", 1);
});
</script>

<template>
  <div class="p-4 sm:p-6 md:p-8">
    <div class="mb-6">
      <h1 class="text-2xl sm:text-3xl font-bold" :class="themeColors.heading">Admin Requests</h1>
      <p class="mt-1 text-sm" :class="themeColors.body">
        Review and approve requests for admin access.
      </p>
    </div>

    <div class="mb-6 flex gap-2 border-b" :class="themeColors.sidebarBorder">
      <button
        v-for="tab in TABS"
        :key="tab.value"
        type="button"
        class="px-4 py-2 text-sm font-medium border-b-2 -mb-px transition-colors"
        :class="
          currentStatus === tab.value
            ? theme === 'dark'
              ? 'border-white text-white'
              : 'border-[#167a76] text-[#167a76]'
            : 'border-transparent ' +
              (theme === 'dark'
                ? 'text-stone-400 hover:text-stone-200'
                : 'text-stone-500 hover:text-stone-700')
        "
        @click="switchTab(tab.value)"
      >
        {{ tab.label }}
      </button>
    </div>

    <div v-if="loadingRequests" class="flex flex-col items-center justify-center py-16 gap-4">
      <div
        class="w-12 h-12 rounded-full border-4 border-t-transparent animate-spin"
        :class="theme === 'dark' ? 'border-stone-500' : 'border-[#167a76]'"
      ></div>
      <p :class="themeColors.body">Loading requests...</p>
    </div>

    <div v-else-if="errorRequests" class="text-center py-16">
      <p class="text-red-500 text-lg">{{ errorRequests }}</p>
      <button
        class="mt-4 px-6 py-2 rounded-full font-medium transition-colors"
        :class="
          theme === 'dark'
            ? 'bg-white/10 text-white hover:bg-white/20'
            : 'bg-[#167a76] text-white hover:bg-[#125e5b]'
        "
        @click="store.fetchRequests(currentStatus, currentPage)"
      >
        Retry
      </button>
    </div>

    <div v-else-if="requests.length === 0" class="text-center py-16">
      <p :class="themeColors.body">No {{ currentStatus }} requests.</p>
    </div>

    <div v-else>
      <div class="space-y-3">
        <div
          v-for="req in requests"
          :key="req.pkid"
          class="rounded-xl border p-4 sm:p-5"
          :class="
            theme === 'dark' ? 'border-white/10 bg-white/[0.03]' : 'border-stone-200 bg-white'
          "
        >
          <div class="flex flex-wrap items-start justify-between gap-3">
            <div>
              <p class="font-semibold" :class="themeColors.heading">
                {{ req.requester?.name || req.requester?.username }}
              </p>
              <p class="text-xs" :class="themeColors.body">
                {{ req.requester?.username }} &middot; {{ req.requester?.email }}
              </p>
            </div>
            <span
              class="inline-flex items-center rounded-full px-3 py-1 text-xs font-semibold"
              :class="statusBadgeClasses(req.status)"
            >
              {{ req.status }}
            </span>
          </div>

          <p v-if="req.reason" class="mt-3 text-sm" :class="themeColors.body">"{{ req.reason }}"</p>

          <div v-if="req.status !== 'pending'" class="mt-3 text-xs" :class="themeColors.body">
            <span v-if="req.reviewer"
              >Reviewed by {{ req.reviewer.name || req.reviewer.username }}</span
            >
            <span v-if="req.reviewed_at"> on {{ req.reviewed_at }}</span>
            <p v-if="req.status === 'rejected' && req.rejection_reason" class="mt-1">
              Rejection reason: {{ req.rejection_reason }}
            </p>
          </div>

          <div v-if="req.status === 'pending'" class="mt-4 flex gap-2">
            <button
              type="button"
              class="px-4 py-2 rounded-lg text-sm font-medium transition-colors disabled:opacity-40 disabled:cursor-not-allowed"
              :class="
                theme === 'dark'
                  ? 'bg-emerald-500/20 text-emerald-200 hover:bg-emerald-500/30'
                  : 'bg-emerald-100 text-emerald-800 hover:bg-emerald-200'
              "
              :disabled="approving.has(req.pkid) || rejecting.has(req.pkid)"
              @click="openApprove(req)"
            >
              Approve
            </button>
            <button
              type="button"
              class="px-4 py-2 rounded-lg text-sm font-medium transition-colors disabled:opacity-40 disabled:cursor-not-allowed"
              :class="
                theme === 'dark'
                  ? 'bg-red-500/20 text-red-200 hover:bg-red-500/30'
                  : 'bg-red-100 text-red-700 hover:bg-red-200'
              "
              :disabled="approving.has(req.pkid) || rejecting.has(req.pkid)"
              @click="openReject(req)"
            >
              Reject
            </button>
          </div>
        </div>
      </div>

      <div
        v-if="lastPage > 1"
        class="mt-6 flex flex-col sm:flex-row items-center justify-between gap-3"
      >
        <p class="text-sm" :class="themeColors.body">
          Showing {{ fromItem }} - {{ toItem }} of {{ total }}
        </p>
        <div class="flex items-center gap-2">
          <button
            class="px-3 py-2 rounded-lg text-sm font-medium transition-colors disabled:opacity-40 disabled:cursor-not-allowed"
            :class="
              theme === 'dark'
                ? 'bg-white/10 text-stone-200 hover:bg-white/20'
                : 'bg-stone-100 text-stone-700 hover:bg-stone-200'
            "
            :disabled="currentPage <= 1 || loadingRequests"
            @click="prevPage"
          >
            Previous
          </button>
          <span class="text-sm" :class="themeColors.body"
            >Page {{ currentPage }} / {{ lastPage }}</span
          >
          <button
            class="px-3 py-2 rounded-lg text-sm font-medium transition-colors disabled:opacity-40 disabled:cursor-not-allowed"
            :class="
              theme === 'dark'
                ? 'bg-white/10 text-stone-200 hover:bg-white/20'
                : 'bg-stone-100 text-stone-700 hover:bg-stone-200'
            "
            :disabled="currentPage >= lastPage || loadingRequests"
            @click="nextPage"
          >
            Next
          </button>
        </div>
      </div>
    </div>

    <ConfirmModal
      v-if="requestToApprove"
      title="Approve this request?"
      confirm-label="Approve"
      cancel-label="Cancel"
      :loading="approving.has(requestToApprove.pkid)"
      @confirm="confirmApprove"
      @cancel="requestToApprove = null"
    >
      <p>
        Grant admin access to
        {{ requestToApprove.requester?.name || requestToApprove.requester?.username }}?
      </p>
      <p v-if="approveError" class="mt-2 text-red-500">{{ approveError }}</p>
    </ConfirmModal>

    <RejectRequestModal
      v-if="requestToReject"
      :loading="rejecting.has(requestToReject.pkid)"
      :error="rejectError"
      @confirm="confirmReject"
      @cancel="requestToReject = null"
    />
  </div>
</template>
