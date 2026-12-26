import { exampleUserId } from '../../db/example-user.ts'
import type { role } from '../../db/schema.ts'

export type Role = (typeof role.enumValues)[number]

type RequireKitchenRole = (kitchenId: string, allowed: Role[]) => Promise<{ userId: string; role: Role }>

// Not a real check. There's no sign-in, so it lets everyone in as the example owner.
// The app can't go online until this checks who's asking and their role in the kitchen.
export const requireKitchenRole: RequireKitchenRole = async () => ({
  userId: exampleUserId,
  role: 'owner',
})
