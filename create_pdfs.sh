#!/bin/bash

echo "�� Converting Markdown to PDF..."

# Method 1: Try using pandoc with different engines
if command -v pandoc &> /dev/null; then
    echo "Using pandoc..."
    
    # Try pdflatex
    if command -v pdflatex &> /dev/null; then
        pandoc TECHNICAL_DOCUMENTATION.md -o TECHNICAL_DOCUMENTATION.pdf --pdf-engine=pdflatex -V geometry:margin=1in 2>/dev/null && echo "✅ Created TECHNICAL_DOCUMENTATION.pdf"
        pandoc TEST_RESULTS_AND_PERFORMANCE.md -o TEST_RESULTS_AND_PERFORMANCE.pdf --pdf-engine=pdflatex -V geometry:margin=1in 2>/dev/null && echo "✅ Created TEST_RESULTS_AND_PERFORMANCE.pdf"
    fi
fi

# Method 2: Use wkhtmltopdf if available
if command -v wkhtmltopdf &> /dev/null; then
    echo "Using wkhtmltopdf..."
    wkhtmltopdf TECHNICAL_DOCUMENTATION.html TECHNICAL_DOCUMENTATION.pdf 2>/dev/null && echo "✅ Created TECHNICAL_DOCUMENTATION.pdf"
    wkhtmltopdf TEST_RESULTS_AND_PERFORMANCE.html TEST_RESULTS_AND_PERFORMANCE.pdf 2>/dev/null && echo "✅ Created TEST_RESULTS_AND_PERFORMANCE.pdf"
fi

# Check if PDFs were created
if [ -f "TECHNICAL_DOCUMENTATION.pdf" ] && [ -f "TEST_RESULTS_AND_PERFORMANCE.pdf" ]; then
    echo ""
    echo "✅ PDF files created successfully!"
    ls -lh *.pdf
else
    echo ""
    echo "⚠️  Automatic PDF conversion not available."
    echo "📋 Manual conversion instructions:"
    echo ""
    echo "Option 1 - Using Browser:"
    echo "  1. Open TECHNICAL_DOCUMENTATION.html in Chrome/Safari"
    echo "  2. Press Cmd+P (Print)"
    echo "  3. Select 'Save as PDF'"
    echo "  4. Save as TECHNICAL_DOCUMENTATION.pdf"
    echo "  5. Repeat for TEST_RESULTS_AND_PERFORMANCE.html"
    echo ""
    echo "Option 2 - Install tools:"
    echo "  brew install pandoc basictex"
    echo "  Then run this script again"
    echo ""
    echo "HTML files are ready at:"
    ls -lh *.html
fi
