import { cva, type VariantProps } from 'class-variance-authority'

export { default as Button } from './Button.vue'

// shadcn-vue New York button, limited to the variants used by map controls.
export const buttonVariants = cva(
  'inline-flex items-center justify-center cursor-pointer border-0 rounded-md transition-colors disabled:pointer-events-none disabled:opacity-50 focus-visible:outline-2 focus-visible:outline-solid focus-visible:-outline-offset-3 focus-visible:outline-ring',
  {
    variants: {
      variant: {
        default: 'bg-primary text-primary-foreground hover:bg-primary/90',
        ghost: 'bg-transparent text-foreground hover:bg-accent hover:text-accent-foreground',
      },
      size: {
        default: 'h-9 px-4 py-2',
        icon: 'size-[38px] p-0',
      },
    },
    defaultVariants: { variant: 'default', size: 'default' },
  },
)

export type ButtonVariants = VariantProps<typeof buttonVariants>
