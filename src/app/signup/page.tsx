import React from 'react'
import { Card, CardHeader, CardTitle, CardDescription, CardContent} from '@/components/ui/card'

export default function page() {
  return (
    <div className='min-h-screen flex justify-between'>
      <Card>
        <CardHeader>
            <CardTitle>SignUp</CardTitle>
            <CardDescription>
                <CardContent></CardContent>
            </CardDescription>
        </CardHeader>
      </Card>
    </div>
  )
}
