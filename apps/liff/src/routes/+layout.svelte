<script lang="ts">
  import '../app.css';

  let { children } = $props();
</script>

<div class="mx-auto min-h-screen max-w-md bg-white">
  {@render children()}
</div>
