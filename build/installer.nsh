; Kaldırırken kullanıcının imlecini geri yükle
!macro customUnInstall
  System::Call 'user32::SystemParametersInfoW(i 0x57, i 0, p 0, i 0)'
!macroend
