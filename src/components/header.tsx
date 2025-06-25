// 'use client';

// import { Button } from '@/components/ui/button';
// import { Badge } from '@/components/ui/badge';
// import { Avatar, AvatarFallback } from '@/components/ui/avatar';
// import {
//   DropdownMenu,
//   DropdownMenuContent,
//   DropdownMenuItem,
//   DropdownMenuSeparator,
//   DropdownMenuTrigger
// } from '@/components/ui/dropdown-menu';
// import { LogOut, Menu, Settings, User } from 'lucide-react';
// import { useAuth } from '../app/context/auth';

// export default function Header() {
//   const { user, signOut } = useAuth();

//   const handleSignOut = async () => {
//     try {
//       await signOut();
//     } catch (error) {
//       console.error('Error signing out:', error);
//     }
//   };

//   return (
//     <header className="border-b bg-white px-6 py-4">
//       <div className="flex items-center justify-between">
//         <div className='flex gap-2 items-center justify-between md:justify-center'>
//           <Menu />
//           <h1 className="text-2xl font-bold text-gray-900">Newark Frontiers - TMS</h1>
//           {/* <p className="text-sm text-gray-600">Employee Onboarding Platform</p> */}
//         </div>

//         <div className="flex items-center gap-4">
//           {user && (
//             <>
//               <Badge variant="default">user</Badge>

//               <DropdownMenu>
//                 <DropdownMenuTrigger asChild>
//                   <Button variant="ghost" className="relative h-10 w-10 rounded-full">
//                     <Avatar className="h-10 w-10">
//                       <AvatarFallback>
//                         {user
//                           .split('@')[0]
//                           .split('.')
//                           .map(name => name[0].toUpperCase())
//                           .join('')}
//                       </AvatarFallback>
//                     </Avatar>
//                   </Button>
//                 </DropdownMenuTrigger>
//                 <DropdownMenuContent className="w-56" align="end">
//                   <div className="flex items-center justify-start gap-2 p-2">
//                     <div className="flex flex-col space-y-1 leading-none">
//                       <p className="font-medium">{user.split('@')[0]}</p>
//                       <p className="w-[200px] truncate text-sm text-muted-foreground">{user}</p>
//                     </div>
//                   </div>
//                   <DropdownMenuSeparator />
//                   <DropdownMenuItem>
//                     <User className="mr-2 h-4 w-4" />
//                     <span>Profile</span>
//                   </DropdownMenuItem>
//                   <DropdownMenuItem>
//                     <Settings className="mr-2 h-4 w-4" />
//                     <span>Settings</span>
//                   </DropdownMenuItem>
//                   <DropdownMenuSeparator />
//                   <DropdownMenuItem onClick={handleSignOut}>
//                     <LogOut className="mr-2 h-4 w-4" />
//                     <span>Log out</span>
//                   </DropdownMenuItem>
//                 </DropdownMenuContent>
//               </DropdownMenu>
//             </>
//           )}
//         </div>
//       </div>
//     </header>
//   );
// };
