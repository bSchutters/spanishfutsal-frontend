import { cn } from "@/lib/utils"
import { Loader2Icon } from "lucide-react"

// Libelle en francais, comme le reste du site. Dans un bouton qui dit deja
// ce qu'il fait, passer aria-hidden pour ne pas l'ajouter au nom du bouton.
function Spinner({ className, ...props }: React.ComponentProps<"svg">) {
  return (
    <Loader2Icon
      role="status"
      aria-label="Chargement"
      className={cn("size-4 animate-spin", className)}
      {...props}
    />
  )
}

export { Spinner }
