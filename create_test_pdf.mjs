import fs from 'fs';
import { jsPDF } from 'jspdf';

// Create a proper PDF with text content for testing
const doc = new jsPDF();

// Add title and content
doc.setFontSize(18);
doc.text('Machine Learning Fundamentals', 20, 30);

doc.setFontSize(14);
doc.text('Introduction', 20, 50);

doc.setFontSize(12);
const intro = 'Machine learning is a subset of artificial intelligence that enables computer\nsystems to automatically learn and improve from experience without being\nexplicitly programmed. It focuses on developing algorithms that can access\ndata and use it to learn for themselves.';
doc.text(intro, 20, 60);

doc.setFontSize(14);
doc.text('Types of Machine Learning', 20, 100);

doc.setFontSize(12);
const types = 'Supervised Learning: Uses labeled training data to learn a mapping function\nfrom input variables to an output variable. Examples include linear regression,\ndecision trees, and neural networks.\n\nUnsupervised Learning: Finds hidden patterns in data without labeled examples.\nCommon techniques include clustering, association rules, and dimensionality\nreduction.\n\nReinforcement Learning: Learns through interaction with an environment,\nreceiving rewards or penalties for actions taken.';
doc.text(types, 20, 110);

doc.setFontSize(14);
doc.text('Key Algorithms', 20, 170);

doc.setFontSize(12);
const algorithms = 'Popular machine learning algorithms include linear regression, logistic\nregression, decision trees, random forests, support vector machines,\nk-means clustering, and neural networks. Each algorithm has strengths\nand weaknesses depending on the problem type and data characteristics.';
doc.text(algorithms, 20, 180);

doc.setFontSize(14);
doc.text('Applications', 20, 220);

doc.setFontSize(12);
const applications = 'Machine learning is widely used in image recognition, natural language\nprocessing, recommendation systems, fraud detection, medical diagnosis,\nautonomous vehicles, and financial trading.';
doc.text(applications, 20, 230);

// Save the PDF
const pdfBuffer = doc.output('arraybuffer');
fs.writeFileSync('test_ml_document.pdf', Buffer.from(pdfBuffer));
console.log('Test PDF created: test_ml_document.pdf');