#!/bin/bash
# topdf.sh in.docx out.pdf  -- OnlyOffice x2t conversion
F=/home/lowkeyshehz/.local/share/onlyoffice/desktopeditors/data/fonts
X=$(mktemp --suffix=.xml)
cat > $X <<XML
<?xml version="1.0" encoding="utf-8"?>
<TaskQueueDataConvert xmlns:xsd="http://www.w3.org/2001/XMLSchema" xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance">
<m_sFileFrom>$1</m_sFileFrom><m_sFileTo>$2</m_sFileTo><m_nFormatTo>513</m_nFormatTo>
<m_sAllFontsPath>$F/AllFonts.js</m_sAllFontsPath><m_sFontDir>$F</m_sFontDir>
<m_sThemeDir>/opt/onlyoffice/desktopeditors/converter/empty</m_sThemeDir><m_bDontSaveAdditional>true</m_bDontSaveAdditional>
</TaskQueueDataConvert>
XML
(cd /opt/onlyoffice/desktopeditors/converter && ./x2t $X)
rm -f $X
