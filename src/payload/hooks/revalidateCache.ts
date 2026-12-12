import { revalidateTag } from 'next/cache'
import type { CollectionAfterChangeHook, CollectionAfterDeleteHook } from 'payload'

function revalidateTags(tags: string[]) {
  for (const tag of tags) {
    // Next 16 exige un second argument. `{ expire: 0 }` interdit de servir
    // l'ancienne version : le premier visiteur apres une saisie de score
    // attend la nouvelle. Avec 'max', il recevait encore l'ancienne pendant
    // que la nouvelle se calculait en arriere-plan.
    revalidateTag(tag, { expire: 0 })
  }
}

export function revalidateAfterChange(tags: string[]): CollectionAfterChangeHook {
  return ({ doc }) => {
    revalidateTags(tags)
    return doc
  }
}

export function revalidateAfterDelete(tags: string[]): CollectionAfterDeleteHook {
  return ({ doc }) => {
    revalidateTags(tags)
    return doc
  }
}
