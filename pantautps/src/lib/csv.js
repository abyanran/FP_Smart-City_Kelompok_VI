export function unduhCSV(nama, kepala, baris) {
  const q = (x) => `"${String(x).replace(/"/g, '""')}"`
  const isi = '﻿' + [kepala, ...baris].map((b) => b.map(q).join(',')).join('\n')
  const a = document.createElement('a')
  a.href = URL.createObjectURL(new Blob([isi], { type: 'text/csv;charset=utf-8' }))
  a.download = nama
  a.click()
  setTimeout(() => URL.revokeObjectURL(a.href), 1000)
}
