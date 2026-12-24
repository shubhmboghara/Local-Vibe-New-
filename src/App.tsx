import { MotionConfig } from "framer-motion"
import { Toaster } from "sonner"
import { QueryProvider } from "@/app/providers/QueryProvider"
import { AuthProvider } from "@/app/providers/AuthProvider"
import { AppRouter } from "@/app/router/AppRouter"

export default function App() {
  return (
    <MotionConfig reducedMotion="user">
      <QueryProvider>
        <AuthProvider>
          <AppRouter />
          <Toaster
            position="bottom-right"
            toastOptions={{
              style: {
                fontFamily: "var(--font-sans)",
                borderRadius: "10px",
                border: "1px solid #E5E4DD",
              },
            }}
          />
        </AuthProvider>
      </QueryProvider>
    </MotionConfig>
  )
}
