<template>
  <div class="info-blurb">
    <i class="fas fa-info-circle" aria-hidden="true"></i>
    <div class="content">
      <slot></slot>
    </div>
  </div>
</template>

<style scoped lang="scss">
@use "@/styles/colors.scss" as *;

.info-blurb {
  margin: 0.5rem 0;
  font-size: 0.875rem;
  display: flex;
  align-items: flex-start;

  .fa-info-circle {
    color: $ocean-blue;
    flex-shrink: 0;
  }

  .content {
    flex: 1;
    margin-left: 0.5rem;
  }
}
</style>
