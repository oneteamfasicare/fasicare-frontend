#!/bin/bash

# List of files to update
FILES=(
  "sales-orders.html"
  "product-parts-simple.html"
  "requisitions.html"
  "ticket-detail.html"
)

for file in "${FILES[@]}"; do
  if [ -f "$file" ]; then
    # Check if file has DOMContentLoaded
    if grep -q "DOMContentLoaded" "$file"; then
      # Check if already has initPermissions
      if ! grep -q "PermissionLoader.initPermissions" "$file"; then
        echo "📝 Processing $file..."
        
        # Find the line with DOMContentLoaded and make it async
        sed -i "s/addEventListener('DOMContentLoaded', function()/addEventListener('DOMContentLoaded', async function()/g" "$file"
        sed -i "s/addEventListener('DOMContentLoaded', () => {/addEventListener('DOMContentLoaded', async () => {/g" "$file"
        
        # Add initPermissions after initResponsiveNav or checkAuth
        if grep -q "initResponsiveNav();" "$file"; then
          sed -i "/initResponsiveNav();/a\\      \\n      // Initialize permissions\\n      await PermissionLoader.initPermissions();" "$file"
          echo "✅ Added permission init to $file"
        elif grep -q "checkAuthOnLoad()" "$file"; then
          sed -i "/checkAuthOnLoad()/a\\      \\n      // Initialize permissions\\n      await PermissionLoader.initPermissions();" "$file"
          echo "✅ Added permission init to $file"
        else
          echo "⚠️  Skipped $file - no suitable insertion point"
        fi
      else
        echo "✓  $file already has permission init"
      fi
    else
      echo "⚠️  $file has no DOMContentLoaded"
    fi
  else
    echo "❌ $file not found"
  fi
done

