<script lang="ts">
  import { getHealth, type Health } from './lib/api';

  let health = $state<Health | null>(null);
  let error = $state<string | null>(null);

  $effect(() => {
    getHealth()
      .then((result) => (health = result))
      .catch((err: unknown) => (error = String(err)));
  });

  const statusText = $derived(
    error
      ? 'เชื่อมต่อ API ไม่สำเร็จ'
      : health
        ? `API: ${health.db === 'up' ? 'พร้อมใช้งาน' : 'ฐานข้อมูลขัดข้อง'}`
        : 'กำลังตรวจสอบระบบ…'
  );
</script>

<main class="mx-auto max-w-3xl p-8">
  <h1 class="text-2xl font-semibold">ศูนย์บริการระบบโปรแกรมจำหน่ายสินค้าเรือนจำ</h1>
  <p class="mt-2 text-sm text-gray-600">ระบบผู้ดูแล (Phase 0 — โครงสร้างพื้นฐาน)</p>
  <p class="mt-6 rounded border border-gray-200 px-4 py-3 text-sm">{statusText}</p>
</main>
