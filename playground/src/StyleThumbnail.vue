<template>
  <svg
    aria-hidden="true"
    class="thumbnail"
    preserveAspectRatio="xMidYMid slice"
    viewBox="0 0 96 60"
  >
    <rect fill="var(--land)" height="60" width="96" />
    <path d="M-1 2 23-4 12 22-4 15ZM45 37l18 5-4 22H29ZM68-2h30v25l-24 8Z" fill="var(--park)" />
    <g fill="none" stroke="var(--street)" stroke-width="1.7">
      <path
        d="M-6 27 21 40l7 19M-2 16l44 20 18 2 19 10 19 9M1 6l33 16 15-2 29 15 21 4M16-3l17 11 22 1 18 10 25-7M25-6l8 12 7 11 4 16-13 27M69-4l-2 20 6 19-9 26M90 0 77 19l3 11-8 34M-1 54 9 31l17-36M26 32l-5 13-8 18M40-3l8 17 13 5 8-4M-1 35l19 11 18 15"
      />
      <path d="M-4 45 30 27l31-4L82-4M10 64l9-30L40-3M81 64l5-21 16-18" stroke-width="3" />
    </g>
    <path
      d="M36-5C25 17 69 17 51 40Q33 53 40 65h12c-10-14 17-18 12-35C60 12 37 13 46-5Z"
      fill="var(--water)"
    />
    <path
      d="M-4 19Q14 27 24 24T41 23Q61 39 73 32L99 7"
      fill="none"
      stroke="var(--artery)"
      stroke-width="3.8"
    />
    <path
      d="M-4 19Q14 27 24 24T41 23Q61 39 73 32L99 7"
      fill="none"
      stroke="var(--street)"
      stroke-width="1.6"
    />
  </svg>
</template>

<style scoped>
.thumbnail {
  --land: #e7e5df;
  --park: #b7dea9;
  --water: #85c5f5;
  --artery: #f8bb56;
  --street: #fff;
  width: 100%;
  height: 100%;
  display: block;
}
.positron {
  --land: #eee;
  --park: #d5e3d8;
  --water: #bed3e2;
  --artery: #d0d2d4;
}
.dark {
  --land: #242934;
  --park: #313e44;
  --water: #101925;
  --artery: #68717f;
  --street: #444c59;
}
</style>
